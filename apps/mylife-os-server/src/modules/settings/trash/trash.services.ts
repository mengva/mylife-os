import superjson, { type SuperJSONResult } from "superjson";
import type { Prisma } from "@/server/generated/client";
import {
    TRASH_ENTITIES,
    TRASH_RETENTION_DAYS,
    type TrashEntity,
    type ZodValidationListTrash,
} from "@/server/packages/schema/settings";
import { settingsError, type SettingsActor } from "../settings.utils";
import { TRASH_HANDLERS } from "./trash.handlers";
import { TrashRepository as Repo, type TrashListRow } from "./trash.repository";
import type { DbClient, TrashItemDto, TrashListDto, TrashRestoreDto, TrashSummary } from "./trash.type";

const DAY_MS = 24 * 60 * 60 * 1000;
const RETENTION_MS = TRASH_RETENTION_DAYS * DAY_MS;
/** Bump when a snapshot shape changes, and teach restore to read the older shape. */
const SNAPSHOT_VERSION = 1;

const isTrashEntity = (value: string): value is TrashEntity => (TRASH_ENTITIES as readonly string[]).includes(value);

/** Prisma unique (P2002) or foreign-key (P2003) violation: the data around the item changed. */
const isConstraintViolation = (error: unknown): boolean => {
    const code = (error as { code?: string } | null)?.code;
    return code === "P2002" || code === "P2003";
};

// The summary was written by the handler of the same entity (see moveToTrash).
const toItemDto = (row: TrashListRow): TrashItemDto =>
    ({
        id: row.id,
        entity: row.entity as TrashEntity,
        summary: row.summary as unknown as TrashSummary,
        deletedAt: row.deletedAt.toISOString(),
        expiresAt: row.expiresAt.toISOString(),
    }) as TrashItemDto;

export class TrashServices {
    /**
     * Copies the data into the trash and deletes it, inside the caller's transaction.
     * Returns the trash item id (for "Undo"), or null when there was nothing to delete.
     */
    static async moveToTrash(db: DbClient, userId: string, entity: TrashEntity, ref: string): Promise<string | null> {
        const captured = await TRASH_HANDLERS[entity].capture(db, userId, ref);
        if (!captured) return null;

        const now = new Date();
        const { id } = await Repo.create(db, {
            userId,
            entity,
            entityId: captured.entityId,
            summary: captured.summary as unknown as Prisma.InputJsonValue,
            snapshot: superjson.serialize(captured.snapshot) as unknown as Prisma.InputJsonValue,
            snapshotVersion: SNAPSHOT_VERSION,
            deletedAt: now,
            expiresAt: new Date(now.getTime() + RETENTION_MS),
        });
        return id;
    }

    /** Same as moveToTrash, in its own transaction. */
    static trash(userId: string, entity: TrashEntity, ref: string): Promise<string | null> {
        return Repo.transaction((db) => this.moveToTrash(db, userId, entity, ref));
    }

    /** The user's trash, newest first. Expired items are removed first. */
    static async list(actor: SettingsActor, input: ZodValidationListTrash): Promise<TrashListDto> {
        const now = new Date();
        await Repo.deleteExpired(now, actor.userId);
        const [rows, total] = await Repo.findPage(
            actor.userId,
            now,
            input.entity,
            (input.page - 1) * input.limit,
            input.limit
        );
        return { items: rows.map(toItemDto), total, page: input.page, limit: input.limit };
    }

    /** Puts the data back and removes the item from the trash, all or nothing. */
    static async restore(actor: SettingsActor, id: string): Promise<TrashRestoreDto> {
        try {
            return await Repo.transaction(async (db) => {
                const item = await Repo.findLive(db, actor.userId, id, new Date());
                if (!item || !isTrashEntity(item.entity) || item.snapshotVersion !== SNAPSHOT_VERSION) {
                    return settingsError(actor, "trashItemNotFound", "NOT_FOUND");
                }
                // Taken out of the trash first: a second restore of the same item waits here,
                // then finds nothing (instead of inserting the same rows twice).
                if ((await Repo.deleteOwned(actor.userId, item.id, db)) !== 1) {
                    return settingsError(actor, "trashItemNotFound", "NOT_FOUND");
                }
                const snapshot = superjson.deserialize(item.snapshot as unknown as SuperJSONResult);
                await TRASH_HANDLERS[item.entity].restore(db, actor, snapshot);
                return { id: item.id, entity: item.entity };
            });
        } catch (error) {
            if (isConstraintViolation(error)) return settingsError(actor, "trashRestoreConflict", "CONFLICT");
            throw error;
        }
    }

    static async deleteForever(actor: SettingsActor, id: string): Promise<{ id: string }> {
        if ((await Repo.deleteOwned(actor.userId, id)) === 0) {
            return settingsError(actor, "trashItemNotFound", "NOT_FOUND");
        }
        return { id };
    }

    static async empty(actor: SettingsActor): Promise<{ count: number }> {
        return { count: await Repo.deleteAllOwned(actor.userId) };
    }

    /** Removes every expired item (all users). Returns how many. */
    static purgeExpired(now: Date = new Date()): Promise<number> {
        return Repo.deleteExpired(now);
    }

    /**
     * Daily clean-up in this server process (there is no job scheduler). Safe with several
     * instances: deleting expired rows twice does nothing the second time. Returns a stop function.
     */
    static startDailyPurge(): () => void {
        const run = () => {
            this.purgeExpired()
                .then((count) => {
                    if (count > 0) console.log(`[trash] removed ${count} expired item(s)`);
                })
                .catch((error: unknown) => console.error("[trash] daily clean-up failed", error));
        };
        const first = setTimeout(run, 60_000);
        const daily = setInterval(run, DAY_MS);
        first.unref?.();
        daily.unref?.();
        return () => {
            clearTimeout(first);
            clearInterval(daily);
        };
    }
}
