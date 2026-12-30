import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { createTestDatabase } from "@/server/utils/util.testDatabase";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ ATTACHMENT_SOURCES, MESSAGE_TYPES }, { MEDIA_KINDS }] = await Promise.all([
    import("@workspace/shared/schema/chat"),
    import("@workspace/shared/schema/media"),
]);

// The gallery, backup and chat file tables as the migrations make them, in a PostgreSQL in memory.

let db: PGlite;
let userId: string;

const newId = () => crypto.randomUUID();
const one = async <T>(sql: string, values: unknown[] = []) => (await db.query<T>(sql, values)).rows[0]!;
/** The PostgreSQL error code, or null when the statement worked. */
const codeOf = (promise: Promise<unknown>) => promise.then(() => null, (error: { code?: string }) => error.code ?? "unknown");
const IN_USE = /^23(001|503)$/;

const addUser = async () => {
    const id = newId();
    const { rows } = await db.query<{ name: string; type: string }>(
        `SELECT column_name AS name, data_type AS type FROM information_schema.columns
         WHERE table_name = 'users' AND is_nullable = 'NO' AND column_default IS NULL AND column_name <> 'id'`
    );
    const names = rows.map(({ name }) => `, "${name}"`).join("");
    const slots = rows.map((_, n) => `, $${n + 2}`).join("");
    const values = rows.map(({ type }) => (type.startsWith("timestamp") ? "2026-12-01T00:00:00Z" : newId()));
    await db.query(`INSERT INTO "users" ("id"${names}) VALUES ($1${slots})`, [id, ...values]);
    return id;
};

const addFile = async (kind: string) => {
    const id = newId();
    await db.query(
        `INSERT INTO "media_assets" ("id", "user_id", "kind", "storage_key", "resource_type", "file_name", "mime_type", "size_bytes", "updated_at")
         VALUES ($1, $2, $3::media_kind, $4, 'video', 'trip.mp4', 'video/mp4', 9, now())`,
        [id, userId, kind, `k/${id}`]
    );
    return id;
};

const addToGallery = async (assetId: string) => {
    const id = newId();
    await db.query(`INSERT INTO "gallery_items" ("id", "user_id", "asset_id", "updated_at") VALUES ($1, $2, $3, now())`, [id, userId, assetId]);
    return id;
};

const addBackup = async (assetId: string | null) => {
    const id = newId();
    await db.query(
        `INSERT INTO "data_backups" ("id", "user_id", "sections", "format_version", "asset_id") VALUES ($1, $2, $3, 2, $4)`,
        [id, userId, ["finance", "music"], assetId]
    );
    return id;
};

const removeFile = (id: string) => db.query(`DELETE FROM "media_assets" WHERE "id" = $1`, [id]);

beforeAll(async () => {
    db = await createTestDatabase();
    userId = await addUser();
}, 30_000);
afterAll(() => db.close());

describe("media_kind", () => {
    it("has the same kinds in the database as in packages/shared", async () => {
        const { rows } = await db.query<{ kind: string }>("SELECT unnest(enum_range(NULL::media_kind))::text AS kind");
        expect(rows.map((row) => row.kind).sort()).toEqual([...MEDIA_KINDS].sort());
    });
});

describe("gallery_items", () => {
    it("keeps a photo and a video, not a favorite until the user says so", async () => {
        for (const kind of ["IMAGE", "VIDEO"]) {
            const id = await addToGallery(await addFile(kind));
            const row = await one<Record<string, unknown>>(`SELECT "is_favorite", "caption", "deleted_at" FROM "gallery_items" WHERE "id" = $1`, [id]);
            expect(row).toEqual({ is_favorite: false, caption: null, deleted_at: null });
        }
    });

    it("refuses the same file twice, and a file that does not exist", async () => {
        const file = await addFile("VIDEO");
        await addToGallery(file);
        expect(await codeOf(addToGallery(file))).toBe("23505");
        expect(await codeOf(addToGallery(newId()))).toBe("23503");
    });

    it("does not let a file go while the gallery shows it", async () => {
        const file = await addFile("IMAGE");
        const item = await addToGallery(file);
        expect(await codeOf(removeFile(file))).toMatch(IN_USE);
        await db.query(`DELETE FROM "gallery_items" WHERE "id" = $1`, [item]);
        expect(await codeOf(removeFile(file))).toBeNull();
    });
});

describe("data_backups", () => {
    it("starts as PENDING without a file, and remembers what it holds", async () => {
        const id = await addBackup(null);
        const row = await one<Record<string, unknown>>(
            `SELECT "status", "sections", "format_version", "asset_id", "completed_at" FROM "data_backups" WHERE "id" = $1`,
            [id]
        );
        expect(row).toEqual({ status: "PENDING", sections: ["finance", "music"], format_version: 2, asset_id: null, completed_at: null });
    });

    it("does not let the file of a backup go, or belong to two backups", async () => {
        const file = await addFile("DOCUMENT");
        await addBackup(file);
        expect(await codeOf(removeFile(file))).toMatch(IN_USE);
        expect(await codeOf(addBackup(file))).toBe("23505");
    });
});

describe("message_attachments", () => {
    let conversationId: string;

    const addMessage = async () => {
        const id = newId();
        await db.query(
            `INSERT INTO "messages" ("id", "conversation_id", "sender_id", "client_message_id", "type") VALUES ($1, $2, $3, $4, 'VIDEO')`,
            [id, conversationId, userId, newId()]
        );
        return id;
    };
    const attach = async (messageId: string, assetId: string) => {
        const id = newId();
        await db.query(`INSERT INTO "message_attachments" ("id", "message_id", "asset_id") VALUES ($1, $2, $3)`, [id, messageId, assetId]);
        return id;
    };

    beforeAll(async () => {
        conversationId = newId();
        await db.query(`INSERT INTO "conversations" ("id", "type", "updated_at") VALUES ($1, 'DIRECT', now())`, [conversationId]);
    });

    it("have the same types and sources in the database as in packages/shared", async () => {
        for (const [name, values] of [["message_type", MESSAGE_TYPES], ["attachment_source", ATTACHMENT_SOURCES]] as const) {
            const { rows } = await db.query<{ value: string }>(`SELECT unnest(enum_range(NULL::${name}))::text AS value`);
            expect(rows.map((row) => row.value).sort()).toEqual([...values].sort());
        }
    });

    it("let one file be sent in many messages, but only once in each", async () => {
        const file = await addFile("VIDEO");
        const [first, second] = [await addMessage(), await addMessage()];
        const row = await one(`SELECT "source", "position" FROM "message_attachments" WHERE "id" = $1`, [await attach(first, file)]);
        expect(row).toEqual({ source: "DEVICE_UPLOAD", position: 0 });
        expect(await codeOf(attach(second, file))).toBeNull();
        expect(await codeOf(attach(first, file))).toBe("23505");
    });

    it("do not let a file go while a message shows it", async () => {
        const file = await addFile("IMAGE");
        await attach(await addMessage(), file);
        expect(await codeOf(removeFile(file))).toMatch(IN_USE);
    });
});
