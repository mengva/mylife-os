import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ GalleryServices: Gallery }, { GalleryRepository: Repo }, { MediaRepository }, { MediaStorage }, { TrashServices }, { isValidChatMediaLink }, { prisma }] =
    await Promise.all([
        import("./gallery.services"),
        import("./gallery.repository"),
        import("@/server/modules/media/media.repository"),
        import("@/server/modules/media/media.storage"),
        import("@/server/modules/settings/trash/trash.services"),
        import("@/server/modules/media/media.chatLink"),
        import("@/server/config/config.db"),
    ]);

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const FILE = "33333333-3333-4333-8333-333333333333";
const actor = { userId: USER, locale: "en" as const };
const at = new Date("2026-12-01T08:00:00.000Z");
const BASE = process.env.CLOUDINARY_FOLDER!;

const { patch, restore } = createPatcher();
afterEach(restore);

const row = (extra: Record<string, unknown> = {}) => ({
    id: "g1", caption: null, takenAt: at, isFavorite: false,
    asset: { id: FILE, kind: "IMAGE", fileName: "a.jpg", sizeBytes: 7n, width: 4, height: 3, durationSeconds: null }, ...extra,
});

/** An upload of the user that waits to be added, and what storage says about it. */
const uploaded = (kind: "IMAGE" | "VIDEO", stored: Record<string, unknown> | null = {}, extra: Record<string, unknown> = {}) => {
    const format = kind === "VIDEO" ? "mp4" : "jpg";
    patch(Repo, "findByAsset", async () => null);
    patch(MediaRepository, "findOwned", async (userId: string, id: string) => userId !== USER ? null : ({
        id, userId, kind, status: "PENDING", storageKey: `${BASE}/gallery-${kind === "VIDEO" ? "videos" : "images"}/${USER}/${id}`, resourceType: "image",
        isPrivate: true, createdAt: new Date(), songCover: null, profileAvatar: null, transactionAttachment: null, messageAttachments: [],
        songAudio: null, contactAvatar: null, conversationAvatar: null, galleryItem: null, dataBackup: null, ...extra,
    }));
    patch(MediaStorage, "findResource", async () => stored && { format, bytes: 500, width: 4, height: 3, ...stored });
    patch(Repo, "transaction", async (run: (db: unknown) => unknown) => run({}));
    const markReady = mock(async () => ({}));
    const create = mock<(data: Record<string, unknown>) => Promise<unknown>>(async () => row());
    const destroy = mock(async () => undefined);
    patch(MediaRepository, "markReady", markReady);
    patch(MediaRepository, "markDeleted", async () => ({ count: 1 }));
    patch(MediaStorage, "destroy", destroy);
    patch(Repo, "create", create);
    return { markReady, create, destroy };
};

describe("gallery: list", () => {
    it("reads only the caller's files, with the filter, and links that work for them alone", async () => {
        const find = mock(async () => [row({ isFavorite: true }), row({ id: "g0" })]);
        patch(MediaRepository, "findLibrary", find);
        const page = await Gallery.list(actor, { limit: 1, kind: "IMAGE", favoritesOnly: true, cursor: "g2" });

        expect(find.mock.calls[0]).toEqual([USER, 1, "IMAGE", "g2", true] as never);
        expect(page.nextCursor).toBe("g1");
        expect(page.items).toHaveLength(1);
        expect(page.items[0]).toMatchObject({ id: "g1", assetId: FILE, isFavorite: true, caption: null, takenAt: at.toISOString(), sizeBytes: 7 });
        const link = Object.fromEntries(new URL(page.items[0]!.url, "https://app.test").searchParams);
        expect(isValidChatMediaLink(USER, FILE, link)).toBe(true);
        expect(isValidChatMediaLink(OTHER, FILE, link)).toBe(false);
    });

    it("asks the database for favorites only when that filter is on", async () => {
        const find = mock<(args: { where: Record<string, unknown> }) => Promise<unknown[]>>(async () => []);
        patch(prisma.galleryItem, "findMany", find);
        await Gallery.list(actor, { limit: 5, favoritesOnly: true });
        await Gallery.list(actor, { limit: 5, favoritesOnly: false });
        expect(find.mock.calls[0]![0].where).toMatchObject({ userId: USER, deletedAt: null, isFavorite: true });
        expect("isFavorite" in find.mock.calls[1]![0].where).toBe(false);
    });
});

describe("gallery: upload and add", () => {
    it("signs a private upload in the caller's own folder for each kind", async () => {
        patch(MediaRepository, "countPendingSince", async () => 0);
        const create = mock<(data: Record<string, unknown>) => Promise<unknown>>(async () => ({}));
        patch(MediaRepository, "create", create);
        patch(MediaStorage, "signUpload", () => ({ url: "u", fields: {} }));
        for (const [mimeType, folder] of [["image/png", "gallery-images"], ["video/mp4", "gallery-videos"]] as const) {
            const { assetId } = await Gallery.createUpload(actor, { fileName: "a", mimeType, sizeBytes: 9 });
            expect(create.mock.calls.at(-1)![0]).toMatchObject({ userId: USER, storageKey: `${BASE}/${folder}/${USER}/${assetId}`, isPrivate: true });
        }
    });

    it("adds an uploaded photo with the facts of storage and the day it was taken", async () => {
        const { markReady, create } = uploaded("IMAGE");
        expect(await Gallery.add(actor, { assetId: FILE, takenAt: at.toISOString() })).toMatchObject({ id: "g1", kind: "IMAGE" });
        expect(markReady.mock.calls[0]).toEqual([FILE, { format: "jpg", sizeBytes: 500, width: 4, height: 3 }, {}] as never);
        expect(create.mock.calls[0]![0]).toEqual({ userId: USER, assetId: FILE, takenAt: at });
    });

    it("gives the same item when the answer of the first time was lost", async () => {
        const { create } = uploaded("IMAGE");
        patch(Repo, "findByAsset", async () => row());
        expect((await Gallery.add(actor, { assetId: FILE })).id).toBe("g1");
        expect(create).not.toHaveBeenCalled();
    });

    it("refuses a file of someone else, one that is not a photo or video, and one that never arrived", async () => {
        const { create } = uploaded("IMAGE");
        expect((await errorOf(Gallery.add({ ...actor, userId: OTHER }, { assetId: FILE })))?.code).toBe("NOT_FOUND");
        uploaded("IMAGE", {}, { kind: "AUDIO" });
        expect((await errorOf(Gallery.add(actor, { assetId: FILE })))?.code).toBe("NOT_FOUND");
        uploaded("IMAGE", null);
        expect((await errorOf(Gallery.add(actor, { assetId: FILE })))?.code).toBe("BAD_REQUEST");
        expect(create).not.toHaveBeenCalled();
    });

    it("checks the real file: a wrong type or size is deleted from storage and refused", async () => {
        for (const [kind, stored] of [["IMAGE", { bytes: 10 * 1024 * 1024 + 1 }], ["VIDEO", { bytes: 50 * 1024 * 1024 + 1 }], ["VIDEO", { format: "avi" }]] as const) {
            const { create, destroy } = uploaded(kind, stored);
            expect((await errorOf(Gallery.add(actor, { assetId: FILE })))?.code).toBe("BAD_REQUEST");
            expect(destroy).toHaveBeenCalledTimes(1);
            expect(create).not.toHaveBeenCalled();
        }
    });

    it("refuses a file made for something else, such as a receipt", async () => {
        uploaded("IMAGE", {}, { storageKey: `${BASE}/receipts/${USER}/${FILE}` });
        expect((await errorOf(Gallery.add(actor, { assetId: FILE })))?.code).toBe("BAD_REQUEST");
        uploaded("IMAGE", {}, { transactionAttachment: { id: "r" } });
        expect((await errorOf(Gallery.add(actor, { assetId: FILE })))?.code).toBe("CONFLICT");
    });
});

describe("gallery: change and remove", () => {
    it("changes only what was sent, only for its owner; an empty caption is no caption", async () => {
        const update = mock<(args: unknown) => Promise<{ count: number }>>(async () => ({ count: 1 }));
        patch(prisma.galleryItem, "updateMany", update);
        patch(Repo, "findOwned", async () => row({ isFavorite: true }));

        expect(await Gallery.update(actor, { id: "g1", isFavorite: true })).toMatchObject({ id: "g1", isFavorite: true });
        await Gallery.update(actor, { id: "g1", caption: "", takenAt: at.toISOString() });
        const where = { id: "g1", userId: USER, deletedAt: null };
        expect(update.mock.calls.map(([args]) => args)).toEqual([
            { where, data: { isFavorite: true } },
            { where, data: { caption: null, takenAt: at } },
        ]);
    });

    it("says not found for an item of someone else or one that is gone", async () => {
        patch(Repo, "update", async () => false);
        patch(TrashServices, "trash", async () => null);
        const notFound = { code: "NOT_FOUND", message: "The photo or video was not found." };
        expect(await errorOf(Gallery.update(actor, { id: "x", isFavorite: true }))).toMatchObject(notFound);
        expect(await errorOf(Gallery.remove(actor, "x"))).toMatchObject(notFound);
    });

    it("moves an item to the trash and returns what Undo needs", async () => {
        const trash = mock(async () => "trash-1");
        patch(TrashServices, "trash", trash);
        expect(await Gallery.remove(actor, "g1")).toEqual({ id: "g1", trashItemId: "trash-1" });
        expect(trash.mock.calls[0]).toEqual([USER, "galleryItem", "g1"] as never);
    });
});
