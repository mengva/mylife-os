import { describe, expect, it } from "bun:test";
import { errorOf, fakeDb } from "./trash.test.utils";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ galleryItemHandler }, { readSnapshot, writeSnapshot, SNAPSHOT_VERSION }, { getSettingsMessage }] = await Promise.all([
    import("./trash.handlers.gallery"),
    import("./trash.snapshot"),
    import("@/server/locales/settings/locale.settings"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "lo" as const, ipAddress: null, userAgent: null };
const at = new Date("2026-12-01T08:00:00.000Z");
const item = {
    id: "g1", userId: USER, assetId: "file", caption: "ວັງວຽງ", takenAt: at, isFavorite: true, createdAt: at, updatedAt: at, deletedAt: null,
};
const found = (messages: number) => ({ ...item, asset: { fileName: "a.jpg", kind: "IMAGE", _count: { messageAttachments: messages } } });
/** The rows go through JSON between a delete and a restore. */
const snapshot = readSnapshot(JSON.parse(JSON.stringify(writeSnapshot({ item }))), SNAPSHOT_VERSION) as { item: typeof item };

describe("trash: gallery item", () => {
    it("deletes only the user's item and releases its file without removing it", async () => {
        const fake = fakeDb({ "galleryItem.findFirst": () => found(0) });
        const captured = await galleryItemHandler.capture(fake.db, USER, "g1");
        expect(fake.args("galleryItem.findFirst")[0]).toMatchObject({ where: { id: "g1", userId: USER } });
        expect(fake.writes()).toEqual(["galleryItem.delete", "mediaAsset.updateMany"]);
        expect(captured).toEqual({
            entityId: "g1",
            summary: { fileName: "a.jpg", kind: "IMAGE", caption: "ວັງວຽງ", takenAt: at.toISOString() },
            snapshot: { item },
        } as never);
    });

    it("does not touch the file while a message shows it", async () => {
        const fake = fakeDb({ "galleryItem.findFirst": () => found(1) });
        await galleryItemHandler.capture(fake.db, USER, "g1");
        expect(fake.writes()).toEqual(["galleryItem.delete"]);
    });

    it("finds nothing for another user's item, and writes nothing", async () => {
        const fake = fakeDb();
        expect(await galleryItemHandler.capture(fake.db, USER, "g1")).toBeNull();
        expect(fake.writes()).toEqual([]);
    });

    it("comes back with its caption, date and heart, and its file in use again", async () => {
        const fake = fakeDb({ "mediaAsset.findMany": () => [{ id: "file" }] });
        await galleryItemHandler.restore(fake.db, actor, snapshot);
        expect(fake.args("mediaAsset.updateMany")[0]).toMatchObject({ data: { status: "READY", deletedAt: null } });
        expect(fake.args("galleryItem.create")).toEqual([{ data: item }]);
    });

    it("says so when the file is no longer in storage", async () => {
        const fake = fakeDb();
        const error = await errorOf(galleryItemHandler.restore(fake.db, actor, snapshot));
        expect(error).toMatchObject({ code: "CONFLICT", message: getSettingsMessage("lo", "trashRestoreGalleryFileMissing") });
        expect(fake.args("galleryItem.create")).toEqual([]);
    });
});
