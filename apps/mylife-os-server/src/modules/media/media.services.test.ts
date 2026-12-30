import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf, fakeTimers } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ MediaServices: Media }, { MediaRepository: Repo }, { MediaStorage }, { MEDIA_IMAGE_MAX_BYTES }, utils] = await Promise.all([
    import("./media.services"),
    import("./media.repository"),
    import("./media.storage"),
    import("@workspace/shared/schema/media"),
    import("./media.utils"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER_SONG = "88888888-8888-4888-8888-888888888888";
const SONG = "55555555-5555-4555-8555-555555555555";
const ASSET = "66666666-6666-4666-8666-666666666666";
const actor = { userId: USER, locale: "en" as const };
const BASE = process.env.CLOUDINARY_FOLDER!;
const KEY = `${BASE}/song-covers/${USER}/${ASSET}`;

const { patch, restore } = createPatcher();
afterEach(restore);

type Asset = {
    id: string; userId: string; kind: string; status: string; storageKey: string; resourceType: string;
    isPrivate: boolean; createdAt: Date; songCover: { id: string } | null; profileAvatar: { userId: string } | null;
    transactionAttachment: { id: string } | null; messageAttachments: { id: string }[]; songAudio: { id: string } | null;
    contactAvatar: { id: string } | null; conversationAvatar: { id: string } | null;
    galleryItem: { id: string } | null; dataBackup: { id: string } | null;
};
const asset = (extra: Partial<Asset> = {}): Asset => ({
    id: ASSET, userId: USER, kind: "IMAGE", status: "PENDING", storageKey: KEY, resourceType: "image",
    isPrivate: false, createdAt: new Date(), songCover: null, profileAvatar: null,
    transactionAttachment: null, messageAttachments: [], songAudio: null, contactAvatar: null, conversationAvatar: null,
    galleryItem: null, dataBackup: null, ...extra,
});

describe("createImageUpload", () => {
    it("records a PENDING asset under the purpose folder of the caller and signs that exact key", async () => {
        patch(Repo, "countPendingSince", async () => 0);
        const create = mock<(data: Record<string, unknown>) => Promise<unknown>>(async () => ({}));
        patch(Repo, "create", create);
        const sign = mock((key: string, type: string, formats: readonly string[]) => ({ url: "u", fields: { key, type, formats: formats.join() } }));
        patch(MediaStorage, "signUpload", sign);

        const result = await Media.createImageUpload(actor, { purpose: "SONG_COVER", fileName: "cover.png", mimeType: "image/png", sizeBytes: 2048 });

        const data = create.mock.calls[0]![0];
        expect(data).toMatchObject({
            userId: USER, kind: "IMAGE", status: "PENDING", resourceType: "image", isPrivate: false,
            fileName: "cover.png", mimeType: "image/png", sizeBytes: 2048n,
        });
        expect(data.storageKey).toBe(`${BASE}/song-covers/${USER}/${result.assetId}`);
        expect(data.id).toBe(result.assetId);
        expect(sign.mock.calls[0]).toEqual([data.storageKey, "image", ["jpg", "jpeg", "png", "webp"], false] as never);
    });

    it("puts avatars in their own folder", async () => {
        patch(Repo, "countPendingSince", async () => 0);
        const create = mock<(data: Record<string, unknown>) => Promise<unknown>>(async () => ({}));
        patch(Repo, "create", create);
        patch(MediaStorage, "signUpload", () => ({ url: "u", fields: {} }));
        const result = await Media.createImageUpload(actor, { purpose: "PROFILE_AVATAR", fileName: "me.jpg", mimeType: "image/jpeg", sizeBytes: 10 });
        expect(create.mock.calls[0]![0].storageKey).toBe(`${BASE}/avatars/${USER}/${result.assetId}`);
    });

    it("stores contact photos as private", async () => {
        patch(Repo, "countPendingSince", async () => 0);
        const create = mock<(data: Record<string, unknown>) => Promise<unknown>>(async () => ({}));
        patch(Repo, "create", create);
        const sign = mock<(...args: unknown[]) => object>(() => ({ url: "u", fields: {} }));
        patch(MediaStorage, "signUpload", sign);
        await Media.createImageUpload(actor, { purpose: "CONTACT_AVATAR", fileName: "noy.jpg", mimeType: "image/jpeg", sizeBytes: 10 });
        expect(create.mock.calls[0]![0]).toMatchObject({ isPrivate: true });
        expect(sign.mock.calls[0]![3]).toBe(true);
    });

    it("looks for an upload where it was signed for, also one started before photos were private", async () => {
        for (const isPrivate of [true, false]) {
            patch(Repo, "findOwned", async () => asset({ storageKey: `${BASE}/contacts/${USER}/${ASSET}`, isPrivate }));
            const find = mock<(...args: unknown[]) => Promise<object>>(async () => ({ format: "jpg", bytes: 10, width: 1, height: 1 }));
            patch(MediaStorage, "findResource", find);
            await Media.verifyUpload(actor, ASSET, "CONTACT_AVATAR", {});
            expect(find.mock.calls[0]![2]).toBe(isPrivate);
        }
    });

    it("refuses when the caller started too many uploads in the last hour", async () => {
        patch(Repo, "countPendingSince", async () => utils.MAX_PENDING_UPLOADS_PER_HOUR);
        const create = mock(async () => ({}));
        patch(Repo, "create", create);
        expect((await errorOf(Media.createImageUpload(actor, { purpose: "SONG_COVER", fileName: "a.png", mimeType: "image/png", sizeBytes: 1 })))?.code)
            .toBe("TOO_MANY_REQUESTS");
        expect(create).not.toHaveBeenCalled();
    });
});

describe("song audio uploads", () => {
    const AUDIO_KEY = `${BASE}/song-audios/${USER}/${ASSET}`;
    const audioAsset = () => asset({ kind: "AUDIO", resourceType: "video", storageKey: AUDIO_KEY });

    it("stores a receipt privately in its own folder", async () => {
        patch(Repo, "countPendingSince", async () => 0);
        const create = mock<(data: Record<string, unknown>) => Promise<unknown>>(async () => ({}));
        patch(Repo, "create", create);
        const sign = mock(() => ({ url: "u", fields: {} }));
        patch(MediaStorage, "signUpload", sign);
        const { assetId } = await Media.createImageUpload(actor, { purpose: "TRANSACTION_RECEIPT", fileName: "bill.jpg", mimeType: "image/jpeg", sizeBytes: 9_000_000 });
        const key = `${BASE}/receipts/${USER}/${assetId}`;
        expect(create.mock.calls[0]![0]).toMatchObject({ storageKey: key, isPrivate: true });
        expect(sign.mock.calls[0]).toEqual([key, "image", ["jpg", "jpeg", "png", "webp"], true] as never);
    });

    it("signs an audio upload in its own folder, with the type taken from the file name", async () => {
        patch(Repo, "countPendingSince", async () => 0);
        const create = mock<(data: Record<string, unknown>) => Promise<unknown>>(async () => ({}));
        patch(Repo, "create", create);
        const sign = mock(() => ({ url: "u", fields: {} }));
        patch(MediaStorage, "signUpload", sign);

        const result = await Media.createAudioUpload(actor, { fileName: "Take 1.M4A", sizeBytes: 2048 });

        const key = `${BASE}/song-audios/${USER}/${result.assetId}`;
        expect(create.mock.calls[0]![0]).toMatchObject({ kind: "AUDIO", resourceType: "video", mimeType: "audio/mp4", storageKey: key });
        expect(sign.mock.calls[0]).toEqual([key, "video", ["mp3", "wav", "m4a", "flac", "ogg"], false] as never);
        expect((await errorOf(Media.createAudioUpload(actor, { fileName: "clip.mp4", sizeBytes: 1 })))?.code).toBe("BAD_REQUEST");
    });

    it("returns the length in whole seconds, or null when storage does not know it", async () => {
        patch(Repo, "findOwned", async () => audioAsset());
        patch(MediaStorage, "findResource", async () => ({ format: "mp3", bytes: 10, width: null, height: null, durationSeconds: 61.6 }));
        expect(await Media.verifyUpload(actor, ASSET, "SONG_AUDIO")).toMatchObject({ format: "mp3", durationSeconds: 62 });
        patch(MediaStorage, "findResource", async () => ({ format: "mp3", bytes: 10, width: null, height: null, durationSeconds: null }));
        expect(await Media.verifyUpload(actor, ASSET, "SONG_AUDIO")).toMatchObject({ durationSeconds: null });
    });

    it("deletes a stored file that is not audio and says so", async () => {
        const destroy = mock(async () => undefined);
        patch(Repo, "findOwned", async () => audioAsset());
        patch(Repo, "markDeleted", async () => ({ count: 1 }));
        patch(MediaStorage, "destroy", destroy);
        patch(MediaStorage, "findResource", async () => ({ format: "mp4", bytes: 10, width: 640, height: 480, durationSeconds: 5 }));
        const error = await errorOf(Media.verifyUpload(actor, ASSET, "SONG_AUDIO"));
        expect(error).toMatchObject({ code: "BAD_REQUEST", message: "The uploaded file is not an accepted audio file or is too large." });
        expect(destroy.mock.calls[0]).toEqual([AUDIO_KEY, "video"] as never);
    });
});

describe("verifyUpload", () => {
    const stored = (resource: unknown) => {
        const find = mock(async () => resource);
        const destroy = mock(async () => undefined);
        const markDeleted = mock(async () => ({ count: 1 }));
        patch(MediaStorage, "findResource", find);
        patch(MediaStorage, "destroy", destroy);
        patch(Repo, "markDeleted", markDeleted);
        return { find, destroy, markDeleted };
    };

    it("returns the real file facts of a valid upload", async () => {
        patch(Repo, "findOwned", async () => asset());
        const { find } = stored({ format: "png", bytes: 5000, width: 600, height: 600 });
        expect(await Media.verifyUpload(actor, ASSET, "SONG_COVER", { songId: SONG })).toEqual({ format: "png", sizeBytes: 5000, width: 600, height: 600 });
        expect(find.mock.calls[0]).toEqual([KEY, "image", false] as never);
    });

    it("answers NOT_FOUND for someone else's asset or a released one", async () => {
        patch(Repo, "findOwned", async () => null);
        expect((await errorOf(Media.verifyUpload(actor, ASSET, "SONG_COVER")))?.code).toBe("NOT_FOUND");
        patch(Repo, "findOwned", async () => asset({ status: "DELETED" }));
        expect((await errorOf(Media.verifyUpload(actor, ASSET, "SONG_COVER")))?.code).toBe("NOT_FOUND");
    });

    it("refuses an asset made for another purpose or another user's folder", async () => {
        const { find } = stored(null);
        patch(Repo, "findOwned", async () => asset({ storageKey: `${BASE}/avatars/${USER}/${ASSET}` }));
        expect((await errorOf(Media.verifyUpload(actor, ASSET, "SONG_COVER")))?.code).toBe("BAD_REQUEST");
        patch(Repo, "findOwned", async () => asset({ kind: "AUDIO" }));
        expect((await errorOf(Media.verifyUpload(actor, ASSET, "SONG_COVER")))?.code).toBe("BAD_REQUEST");
        expect(find).not.toHaveBeenCalled();
    });

    it("refuses an image already used as another song's cover", async () => {
        patch(Repo, "findOwned", async () => asset({ status: "READY", songCover: { id: OTHER_SONG } }));
        expect((await errorOf(Media.verifyUpload(actor, ASSET, "SONG_COVER", { songId: SONG })))?.code).toBe("CONFLICT");
    });

    it("refuses the caller's avatar as a song cover, and a cover as an avatar", async () => {
        patch(Repo, "findOwned", async () => asset({ status: "READY", profileAvatar: { userId: USER } }));
        expect((await errorOf(Media.verifyUpload(actor, ASSET, "SONG_COVER", { songId: SONG })))?.code).toBe("CONFLICT");
        // A cover lives in the song-covers folder, so it is not an avatar upload at all.
        patch(Repo, "findOwned", async () => asset({ status: "READY", songCover: { id: SONG } }));
        expect((await errorOf(Media.verifyUpload(actor, ASSET, "PROFILE_AVATAR", { avatarOfUserId: USER })))?.code).toBe("BAD_REQUEST");
    });

    it("refuses a file already attached to a transaction, a message or a song audio, used as a contact or group photo, or kept in the gallery or a backup", async () => {
        for (const link of [
            { transactionAttachment: { id: "f" } }, { messageAttachments: [{ id: "f" }] }, { songAudio: { id: "f" } },
            { contactAvatar: { id: "c" } }, { conversationAvatar: { id: "g" } },
            { galleryItem: { id: "p" } }, { dataBackup: { id: "b" } },
        ]) {
            patch(Repo, "findOwned", async () => asset({ status: "READY", ...link }));
            expect((await errorOf(Media.verifyUpload(actor, ASSET, "SONG_COVER", { songId: SONG })))?.code).toBe("CONFLICT");
        }
    });

    it("accepts a contact's own photo again, and refuses another contact's photo", async () => {
        const key = `${BASE}/contacts/${USER}/${ASSET}`;
        patch(Repo, "findOwned", async () => asset({ status: "READY", storageKey: key, contactAvatar: { id: "c1" } }));
        expect(await Media.verifyUpload(actor, ASSET, "CONTACT_AVATAR", { contactId: "c1" })).toBeNull();
        expect((await errorOf(Media.verifyUpload(actor, ASSET, "CONTACT_AVATAR", { contactId: "c2" })))?.code).toBe("CONFLICT");
        // A profile photo lives in the avatars folder, so it is not a contact photo upload.
        patch(Repo, "findOwned", async () => asset({ status: "READY", storageKey: `${BASE}/avatars/${USER}/${ASSET}` }));
        expect((await errorOf(Media.verifyUpload(actor, ASSET, "CONTACT_AVATAR", { contactId: "c1" })))?.code).toBe("BAD_REQUEST");
    });

    it("accepts the caller's current avatar again without a storage call", async () => {
        patch(Repo, "findOwned", async () =>
            asset({ status: "READY", storageKey: `${BASE}/avatars/${USER}/${ASSET}`, profileAvatar: { userId: USER } }));
        const { find } = stored(null);
        expect(await Media.verifyUpload(actor, ASSET, "PROFILE_AVATAR", { avatarOfUserId: USER })).toBeNull();
        expect(find).not.toHaveBeenCalled();
    });

    it("needs no storage call for an image already confirmed", async () => {
        patch(Repo, "findOwned", async () => asset({ status: "READY", songCover: { id: SONG } }));
        const { find } = stored(null);
        expect(await Media.verifyUpload(actor, ASSET, "SONG_COVER", { songId: SONG })).toBeNull();
        expect(find).not.toHaveBeenCalled();
    });

    it("refuses an upload that never reached storage, or is older than a day", async () => {
        patch(Repo, "findOwned", async () => asset());
        stored(null);
        expect(await errorOf(Media.verifyUpload(actor, ASSET, "SONG_COVER"))).toMatchObject({
            code: "BAD_REQUEST", message: "The upload did not finish. Please choose the file again.",
        });
        patch(Repo, "findOwned", async () => asset({ createdAt: new Date(Date.now() - utils.PENDING_UPLOAD_TTL_MS - 1000) }));
        const { find } = stored({ format: "png", bytes: 10, width: 1, height: 1 });
        expect((await errorOf(Media.verifyUpload(actor, ASSET, "SONG_COVER")))?.code).toBe("BAD_REQUEST");
        expect(find).not.toHaveBeenCalled();
    });

    it("deletes a stored file of the wrong format or over the size limit at once", async () => {
        for (const resource of [
            { format: "gif", bytes: 10, width: 1, height: 1 },
            { format: "png", bytes: MEDIA_IMAGE_MAX_BYTES + 1, width: 1, height: 1 },
        ]) {
            patch(Repo, "findOwned", async () => asset());
            const { destroy, markDeleted } = stored(resource);
            expect((await errorOf(Media.verifyUpload(actor, ASSET, "SONG_COVER")))?.code).toBe("BAD_REQUEST");
            expect(destroy.mock.calls[0]).toEqual([KEY, "image"] as never);
            expect(markDeleted.mock.calls[0]).toEqual([[ASSET]] as never);
        }
    });
});

describe("purge", () => {
    const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `a${i}`, storageKey: `k${i}`, resourceType: "image" }));

    it("first releases READY files nothing uses, unchanged for the grace period", async () => {
        const now = new Date("2026-12-24T00:00:00.000Z");
        const orphans = mock<(before: Date, at: Date) => Promise<number>>(async () => 3);
        patch(Repo, "markOrphansDeleted", orphans);
        patch(Repo, "findPurgeable", async () => []);
        patch(console, "log", () => undefined);
        await Media.purge(now);
        const [before, at] = orphans.mock.calls[0]!;
        expect(now.getTime() - before.getTime()).toBe(utils.ORPHAN_GRACE_MS);
        expect(at).toBe(now);
    });

    it("removes unconfirmed uploads after a day and released files after the retention", async () => {
        const now = new Date("2026-12-24T00:00:00.000Z");
        patch(Repo, "markOrphansDeleted", async () => 0);
        const find = mock<(pendingBefore: Date, deletedBefore: Date, take: number) => Promise<unknown[]>>(async () => rows(2));
        const destroy = mock(async () => undefined);
        const remove = mock(async () => ({}));
        patch(Repo, "findPurgeable", find);
        patch(MediaStorage, "destroy", destroy);
        patch(Repo, "deleteById", remove);

        expect(await Media.purge(now)).toBe(2);
        const [pendingBefore, deletedBefore] = find.mock.calls[0]!;
        expect(now.getTime() - pendingBefore.getTime()).toBe(utils.PENDING_UPLOAD_TTL_MS);
        expect(now.getTime() - deletedBefore.getTime()).toBe(utils.DELETED_MEDIA_RETENTION_MS);
        expect(destroy.mock.calls).toEqual([["k0", "image"], ["k1", "image"]] as never);
        expect(remove.mock.calls).toEqual([["a0"], ["a1"]] as never);
    });

    it("keeps the row when storage cannot delete the file, and stops when storage is down", async () => {
        patch(Repo, "markOrphansDeleted", async () => 0);
        const find = mock(async () => rows(100));
        const remove = mock(async () => ({}));
        patch(Repo, "findPurgeable", find);
        patch(MediaStorage, "destroy", async () => {
            throw new Error("storage down");
        });
        patch(Repo, "deleteById", remove);
        patch(console, "error", () => undefined);

        expect(await Media.purge()).toBe(0);
        expect(remove).not.toHaveBeenCalled();
        expect(find).toHaveBeenCalledTimes(1);
    });
});

describe("chat uploads", () => {
    it("keeps photos and videos private, each kind in its own folder of the caller", async () => {
        patch(Repo, "countPendingSince", async () => 0);
        const create = mock<(data: Record<string, unknown>) => Promise<unknown>>(async () => ({}));
        patch(Repo, "create", create);
        const sign = mock<(...args: unknown[]) => object>(() => ({ url: "u", fields: {} }));
        patch(MediaStorage, "signUpload", sign);

        for (const [mimeType, kind, resourceType, folder, formats] of [
            ["image/png", "IMAGE", "image", "chat-images", ["jpg", "jpeg", "png", "webp"]],
            ["video/quicktime", "VIDEO", "video", "chat-videos", ["mp4", "webm", "mov"]],
        ] as const) {
            const { assetId } = await Media.createChatUpload(actor, { fileName: "a.bin", mimeType, sizeBytes: 10 });
            const storageKey = `${BASE}/${folder}/${USER}/${assetId}`;
            expect(create.mock.calls.at(-1)![0]).toMatchObject({ userId: USER, kind, resourceType, storageKey, isPrivate: true, status: "PENDING" });
            expect(sign.mock.calls.at(-1)).toEqual([storageKey, resourceType, formats, true]);
        }
    });
});

describe("listLibrary", () => {
    const row = (n: number, kind = "IMAGE") => ({
        id: `g${n}`, caption: null, takenAt: new Date(n),
        asset: { id: `a${n}`, kind, fileName: "x", sizeBytes: 7n, width: 1, height: 1, durationSeconds: null },
    });

    it("asks only for the caller's files, and pages them", async () => {
        const findLibrary = mock(async () => [row(3, "VIDEO"), row(2), row(1)]); // limit + 1 rows
        patch(Repo, "findLibrary", findLibrary);

        const page = await Media.listLibrary(actor, { limit: 2, kind: "IMAGE", cursor: "g4" });

        expect(findLibrary.mock.calls[0]).toEqual([USER, 2, "IMAGE", "g4"] as never);
        expect(page.items.map((item) => [item.id, item.assetId, item.kind, item.sizeBytes])).toEqual([["g3", "a3", "VIDEO", 7], ["g2", "a2", "IMAGE", 7]]);
        expect(page.items[1]!.url).toStartWith("/media/chat/a2?");
        expect(page.nextCursor).toBe("g2");
        patch(Repo, "findLibrary", async () => [row(1)]);
        expect((await Media.listLibrary(actor, { limit: 2 })).nextCursor).toBeNull();
    });
});

describe("openDownload", () => {
    const file = { status: 200 as const, body: new Response("x").body!, contentLength: "1", contentRange: null };
    const stored = (kind: string, format: string | null, fileName: string) =>
        patch(Repo, "findLibraryFile", async (userId: string, id: string) =>
            userId === USER && id === ASSET ? { storageKey: KEY, isPrivate: true, kind, format, fileName } : null);

    it("opens the original of a photo, not the smaller WebP copy", async () => {
        stored("IMAGE", "jpg", "ວັງວຽງ.jpg");
        const openImage = mock(async () => file);
        const readImage = mock(async () => null);
        patch(MediaStorage, "openImage", openImage);
        patch(MediaStorage, "readImage", readImage);
        expect(await Media.openDownload(USER, ASSET)).toEqual({ file, contentType: "image/jpeg", fileName: "ວັງວຽງ.jpg" });
        expect(openImage.mock.calls[0]).toEqual([KEY, "jpg", true] as never);
        expect(readImage).not.toHaveBeenCalled();
    });

    it("opens a whole video under its real type", async () => {
        stored("VIDEO", "mov", "trip.mov");
        const openVideo = mock(async () => file);
        patch(MediaStorage, "openVideo", openVideo);
        expect(await Media.openDownload(USER, ASSET)).toEqual({ file, contentType: "video/quicktime", fileName: "trip.mov" });
        expect(openVideo.mock.calls[0]).toEqual([KEY, "mov", true] as never);
    });

    it("finds nothing for someone else, or when the file is gone, and hides why storage failed", async () => {
        stored("IMAGE", "png", "a.png");
        const openImage = mock<() => Promise<null>>(async () => null);
        patch(MediaStorage, "openImage", openImage);
        expect(await Media.openDownload("22222222-2222-4222-8222-222222222222", ASSET)).toBeNull();
        expect(openImage).not.toHaveBeenCalled();
        expect(await Media.openDownload(USER, ASSET)).toBeNull();

        patch(console, "error", () => undefined);
        openImage.mockImplementation(async () => { throw new Error("Storage answered 500 for an image"); });
        expect(await Media.openDownload(USER, ASSET)).toBe("unavailable");
    });
});

describe("attachmentHeader", () => {
    it("keeps any file name, and nothing in it can end the header early", () => {
        expect(utils.attachmentHeader("trip 1.jpg")).toBe("attachment; filename=\"trip 1.jpg\"; filename*=UTF-8''trip%201.jpg");
        expect(utils.attachmentHeader("ຮູບ.jpg")).toBe("attachment; filename=\"___.jpg\"; filename*=UTF-8''%E0%BA%AE%E0%BA%B9%E0%BA%9A.jpg");
        expect(utils.attachmentHeader("a\"; x='(1)*\r\n.png")).toBe(
            "attachment; filename=\"a_; x='(1)*__.png\"; filename*=UTF-8''a%22%3B%20x%3D%27%281%29%2A%0D%0A.png"
        );
    });
});

describe("removeDiscarded", () => {
    const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `a${i}`, storageKey: `k${i}`, resourceType: i % 2 ? "video" : "image" }));

    it("removes the files from storage and then their rows", async () => {
        const find = mock(async () => rows(12));
        const destroy = mock(async () => undefined);
        const remove = mock(async () => ({}));
        patch(Repo, "findDiscarded", find);
        patch(MediaStorage, "destroy", destroy);
        patch(Repo, "deleteById", remove);
        expect(await Media.removeDiscarded(["a0", "a1"])).toBe(12);
        expect(find.mock.calls[0]).toEqual([["a0", "a1"]] as never);
        expect(destroy.mock.calls.slice(0, 2)).toEqual([["k0", "image"], ["k1", "video"]] as never);
        expect(remove).toHaveBeenCalledTimes(12);
    });

    it("keeps the row of a file storage could not delete, for the daily clean-up, and never throws", async () => {
        patch(console, "error", () => undefined);
        patch(Repo, "findDiscarded", async () => rows(3));
        const remove = mock(async () => ({}));
        patch(Repo, "deleteById", remove);
        patch(MediaStorage, "destroy", async (key: string) => { if (key === "k1") throw new Error("storage down"); });
        expect(await Media.removeDiscarded(["a0", "a1", "a2"])).toBe(2);
        expect(remove.mock.calls).toEqual([["a0"], ["a2"]] as never);

        patch(Repo, "findDiscarded", async () => { throw new Error("database down"); });
        expect(await Media.removeDiscarded(["a0"])).toBe(0);
        expect(await Media.removeDiscarded([])).toBe(0);
    });
});

describe("openSongDownload", () => {
    it("opens the original audio of the user's own song only", async () => {
        const file = { status: 200 as const, body: new Response("x").body!, contentLength: "1", contentRange: null };
        patch(Repo, "findSongAudio", async (userId: string) =>
            userId === USER ? { storageKey: "k", isPrivate: false, format: "m4a", fileName: "ເພງ.m4a" } : null);
        const openAudio = mock(async () => file);
        patch(MediaStorage, "openAudio", openAudio);
        expect(await Media.openSongDownload(USER, ASSET)).toEqual({ file, contentType: "audio/mp4", fileName: "ເພງ.m4a" });
        expect(openAudio.mock.calls).toEqual([["k", false]] as never);
        expect(await Media.openSongDownload("22222222-2222-4222-8222-222222222222", ASSET)).toBeNull();
        expect(openAudio).toHaveBeenCalledTimes(1);
    });
});

describe("daily clean-up", () => {
    it("starts 90 seconds after the server, then once a day, also after one that failed", async () => {
        const timers = fakeTimers(patch);
        const logged = mock(() => undefined);
        patch(console, "error", logged);
        const purge = mock(async () => 0).mockRejectedValueOnce(new Error("database down"));
        patch(Media, "purge", purge);

        const stop = Media.startDailyPurge();
        expect(timers.map(({ kind, ms }) => [kind, ms])).toEqual([["once", 90_000], ["repeat", 86_400_000]]);
        expect(purge).not.toHaveBeenCalled();

        timers[0]!.run();
        await Promise.resolve().then(() => undefined);
        expect(purge).toHaveBeenCalledTimes(1);
        expect(logged).toHaveBeenCalledTimes(1);
        timers[1]!.run();
        expect(purge).toHaveBeenCalledTimes(2);

        stop();
        expect(timers).toEqual([]);
    });
});
