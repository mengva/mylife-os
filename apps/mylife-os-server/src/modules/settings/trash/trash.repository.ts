import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import type { TrashEntity } from "@workspace/shared/schema/settings";
import type { DbClient } from "./trash.type";

const TRASH_SELECT = {
    id: true,
    entity: true,
    summary: true,
    deletedAt: true,
    expiresAt: true,
} satisfies Prisma.TrashItemSelect;

/** What a restore or a delete forever needs. */
const SNAPSHOT_SELECT = { id: true, entity: true, snapshot: true, snapshotVersion: true } satisfies Prisma.TrashItemSelect;

export type TrashSnapshotRow = Prisma.TrashItemGetPayload<{ select: typeof SNAPSHOT_SELECT }>;

export type TrashListRow = Prisma.TrashItemGetPayload<{ select: typeof TRASH_SELECT }>;

/** Only the owner's items that have not expired yet. */
const liveWhere = (userId: string, now: Date, entity?: TrashEntity): Prisma.TrashItemWhereInput => ({
    userId,
    expiresAt: { gt: now },
    ...(entity ? { entity } : {}),
});

export class TrashRepository {
    static create(db: DbClient, data: Prisma.TrashItemUncheckedCreateInput) {
        return db.trashItem.create({ data, select: { id: true } });
    }

    /** Newest first. */
    static findPage(userId: string, now: Date, entity: TrashEntity | undefined, skip: number, take: number) {
        const where = liveWhere(userId, now, entity);
        return Promise.all([
            prisma.trashItem.findMany({ where, select: TRASH_SELECT, orderBy: { deletedAt: "desc" }, skip, take }),
            prisma.trashItem.count({ where }),
        ]);
    }

    static findLive(db: DbClient, userId: string, id: string, now: Date) {
        return db.trashItem.findFirst({
            where: { id, ...liveWhere(userId, now) },
            select: SNAPSHOT_SELECT,
        });
    }

    /** Returns how many rows were deleted (0 when the item is gone or belongs to someone else). */
    static async deleteOwned(userId: string, id: string, db: DbClient | typeof prisma = prisma) {
        const { count } = await db.trashItem.deleteMany({ where: { id, userId } });
        return count;
    }

    /** One item with its copy of the rows, also when it expired. */
    static findOwned(db: DbClient, userId: string, id: string) {
        return db.trashItem.findFirst({ where: { id, userId }, select: SNAPSHOT_SELECT });
    }

    /** Some of what the user deleted until `until`, for emptying the trash part by part. */
    static findOwnedUntil(db: DbClient, userId: string, until: Date, take: number) {
        return db.trashItem.findMany({ where: { userId, deletedAt: { lte: until } }, select: SNAPSHOT_SELECT, take });
    }

    static async deleteManyOwned(db: DbClient, userId: string, ids: string[]) {
        const { count } = await db.trashItem.deleteMany({ where: { id: { in: ids }, userId } });
        return count;
    }

    /** Removes expired items: one user's, or everyone's when userId is omitted. */
    static async deleteExpired(now: Date, userId?: string) {
        const { count } = await prisma.trashItem.deleteMany({
            where: { expiresAt: { lte: now }, ...(userId ? { userId } : {}) },
        });
        return count;
    }

    static transaction<T>(handler: (db: DbClient) => Promise<T>) {
        return prisma.$transaction(handler);
    }
}
