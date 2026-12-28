import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [
    { MusicSongsServices: Songs, normalizeLyrics, toLyricsPreview, LYRICS_PREVIEW_LENGTH, COVER_SIZE, COVER_THUMBNAIL_SIZE },
    { MusicSongsRepository: Repo },
    { MediaServices },
    { MediaStorage },
    { TrashServices },
] = await Promise.all([
    import("./songs.services"),
    import("./songs.repository"),
    import("@/server/modules/media/media.services"),
    import("@/server/modules/media/media.storage"),
    import("@/server/modules/settings/trash/trash.services"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const SONG = "55555555-5555-4555-8555-555555555555";
const actor = { userId: USER, locale: "en" as const };
const DB = { db: true };
const at = new Date("2026-12-01T00:00:00.000Z");

type Row = {
    id: string; title: string; styles: string[]; isFavorite: boolean; createdAt: Date; updatedAt: Date;
    versions: { versionNumber: number; lyrics: string; createdAt: Date }[];
    _count: { versions: number; audios: number };
    coverAsset: { id: string; storageKey: string } | null;
    folder: { id: string; name: string } | null;
};

const ASSET = "66666666-6666-4666-8666-666666666666";
const OLD_ASSET = "77777777-7777-4777-8777-777777777777";

const row = (extra: Partial<Row> = {}): Row => ({
    id: SONG, title: "ດອກຈຳປາ", styles: ["Slow ballad", "Acoustic"], isFavorite: false, createdAt: at, updatedAt: at,
    versions: [{ versionNumber: 2, lyrics: "line one\nline two", createdAt: at }],
    _count: { versions: 2, audios: 0 },
    coverAsset: null,
    folder: null,
    ...extra,
});

const { patch, restore } = createPatcher();

/** Repo.transaction runs the handler with DB and records the timeout it was given. */
const inTransaction = () => {
    // Typed with the timeout the service passes as the second argument.
    const transaction = mock<(handler: (db: unknown) => unknown, timeoutMs?: number) => Promise<unknown>>(async (handler) => handler(DB));
    patch(Repo, "transaction", transaction);
    return transaction;
};

afterEach(restore);

describe("lyrics helpers", () => {
    it("turns Windows and old Mac line breaks into \\n and trims the ends", () => {
        expect(normalizeLyrics("  a\r\nb\rc\n  ")).toBe("a\nb\nc");
    });

    it("shows the lines of a preview on one row and cuts long lyrics", () => {
        expect(toLyricsPreview("one\n\ntwo\nthree")).toBe("one / two / three");
        const preview = toLyricsPreview("ກ".repeat(LYRICS_PREVIEW_LENGTH + 50));
        expect(preview.endsWith("…")).toBe(true);
        expect(preview.length).toBe(LYRICS_PREVIEW_LENGTH + 1);
    });
});

describe("list", () => {
    it("pages the caller's songs with their styles and a lyrics preview", async () => {
        const findSongs = mock(async () => [[row()], 21] as const);
        patch(Repo, "findSongs", findSongs);

        const result = await Songs.list(actor, { search: "love", page: 2, limit: 10 });

        expect(findSongs.mock.calls[0]).toEqual([USER, { search: "love", favoritesOnly: undefined }, 10, 10] as never);
        expect(result).toEqual({
            items: [{
                id: SONG, title: "ດອກຈຳປາ", styles: ["Slow ballad", "Acoustic"], lyricsPreview: "line one / line two",
                cover: null, folder: null, isFavorite: false, versionCount: 2, updatedAt: at.toISOString(),
            }],
            total: 21, page: 2, limit: 10,
        });
    });
});

describe("favorites", () => {
    const favorite = (current: Row | null) => {
        const findById = mock(async () => current);
        const setFavorite = mock(async (_song: unknown, isFavorite: boolean) => row({ isFavorite }));
        patch(Repo, "findById", findById);
        patch(Repo, "setFavorite", setFavorite);
        return { findById, setFavorite };
    };

    it("lists only the caller's favorites when asked", async () => {
        const findSongs = mock(async () => [[row({ isFavorite: true })], 1] as const);
        patch(Repo, "findSongs", findSongs);

        const result = await Songs.list(actor, { favoritesOnly: true, page: 1, limit: 20 });

        expect(findSongs.mock.calls[0]).toEqual([USER, { search: undefined, favoritesOnly: true }, 0, 20] as never);
        expect(result.items[0]!.isFavorite).toBe(true);
    });

    it("gives a song a heart and takes it away again", async () => {
        const song = row();
        const { findById, setFavorite } = favorite(song);
        expect((await Songs.setFavorite(actor, { id: SONG, isFavorite: true })).isFavorite).toBe(true);
        expect(findById.mock.calls[0]).toEqual([USER, SONG] as never);
        expect(setFavorite.mock.calls[0]).toEqual([song, true]);

        const loved = favorite(row({ isFavorite: true }));
        expect((await Songs.setFavorite(actor, { id: SONG, isFavorite: false })).isFavorite).toBe(false);
        expect(loved.setFavorite).toHaveBeenCalledTimes(1);
    });

    it("writes nothing when the song already is as asked", async () => {
        const { setFavorite } = favorite(row({ isFavorite: true }));
        expect((await Songs.setFavorite(actor, { id: SONG, isFavorite: true })).isFavorite).toBe(true);
        expect(setFavorite).not.toHaveBeenCalled();
    });

    it("answers NOT_FOUND for a song that is missing or not the caller's", async () => {
        const { setFavorite } = favorite(null);
        expect(await errorOf(Songs.setFavorite(actor, { id: SONG, isFavorite: true }))).toMatchObject({
            code: "NOT_FOUND", message: "Song was not found.",
        });
        expect(setFavorite).not.toHaveBeenCalled();
    });
});

describe("folders", () => {
    const POP = { id: "88888888-8888-4888-8888-888888888888", name: "Pop" };
    /** `own`: the folder belongs to the caller. */
    const writes = (own: boolean) => {
        inTransaction();
        const findOwnFolder = mock(async () => (own ? { id: POP.id } : null));
        const create = mock(async () => row({ folder: POP }));
        const update = mock(async () => row({ folder: POP }));
        const createVersion = mock(async () => ({}));
        patch(Repo, "findOwnFolder", findOwnFolder);
        patch(Repo, "findById", async () => row());
        patch(Repo, "create", create);
        patch(Repo, "update", update);
        patch(Repo, "createVersion", createVersion);
        return { findOwnFolder, create, update, createVersion };
    };

    it("lists only the songs of a folder when asked, each with its folder", async () => {
        const findSongs = mock(async () => [[row({ folder: POP })], 1] as const);
        patch(Repo, "findSongs", findSongs);
        const { items } = await Songs.list(actor, { folderId: POP.id, page: 1, limit: 20 });
        expect(findSongs.mock.calls[0]).toEqual([USER, { folderId: POP.id }, 0, 20] as never);
        expect(items[0]!.folder).toEqual(POP);
    });

    it("saves a new song in a folder of the caller", async () => {
        const { findOwnFolder, create } = writes(true);
        const saved = await Songs.create(actor, { title: "New", styles: [], lyrics: "a", folderId: POP.id });
        expect(findOwnFolder.mock.calls[0]).toEqual([USER, POP.id] as never);
        expect(create.mock.calls[0]).toEqual([USER, { title: "New", styles: [], lyrics: "a", folderId: POP.id }] as never);
        expect(saved.folder).toEqual(POP);
    });

    it("moves a song to another folder, inside the transaction, and takes it out with null", async () => {
        const { findOwnFolder, update } = writes(true);
        await Songs.update(actor, { id: SONG, folderId: POP.id });
        expect(findOwnFolder.mock.calls[0]).toEqual([USER, POP.id, DB] as never);
        expect(update.mock.calls[0]).toEqual([SONG, { folderId: POP.id }, DB] as never);

        await Songs.update(actor, { id: SONG, folderId: null });
        expect(findOwnFolder).toHaveBeenCalledTimes(1);
        expect((update.mock.calls as unknown[][])[1]?.[1]).toHaveProperty("folderId", null);
    });

    it("refuses a folder that is missing or someone else's before writing anything", async () => {
        const { create, update, createVersion } = writes(false);
        const refused = { code: "NOT_FOUND", message: "Folder was not found." };
        expect(await errorOf(Songs.create(actor, { title: "New", styles: [], lyrics: "a", folderId: POP.id }))).toMatchObject(refused);
        expect(await errorOf(Songs.update(actor, { id: SONG, lyrics: "new words", folderId: POP.id }))).toMatchObject(refused);
        for (const write of [create, update, createVersion]) expect(write).not.toHaveBeenCalled();
    });
});

describe("cover URLs", () => {
    it("gives a small square for lists and a larger one for the song view", async () => {
        patch(MediaStorage, "imageUrl", (key: string, size: number) => `img:${key}:${size}`);
        patch(Repo, "findById", async () => row({ coverAsset: { id: ASSET, storageKey: "app/song-covers/u/a" } }));
        expect((await Songs.get(actor, SONG)).cover).toEqual({
            assetId: ASSET,
            thumbnailUrl: `img:app/song-covers/u/a:${COVER_THUMBNAIL_SIZE}`,
            url: `img:app/song-covers/u/a:${COVER_SIZE}`,
        });
    });
});

describe("get", () => {
    it("returns the full latest lyrics of the caller's song", async () => {
        const findById = mock(async () => row());
        patch(Repo, "findById", findById);

        expect(await Songs.get(actor, SONG)).toMatchObject({ lyrics: "line one\nline two", versionNumber: 2, versionCount: 2, audioCount: 0 });
        expect(findById.mock.calls[0]).toEqual([USER, SONG] as never);
    });

    it("answers NOT_FOUND for a song that is missing or not the caller's", async () => {
        patch(Repo, "findById", async () => null);
        expect(await errorOf(Songs.get(actor, SONG))).toMatchObject({ code: "NOT_FOUND", message: "Song was not found." });
    });
});

describe("create", () => {
    it("saves name, styles and normalized lyrics for the caller", async () => {
        const create = mock<(userId: string, data: Record<string, unknown>) => Promise<Row>>(async () =>
            row({ versions: [{ versionNumber: 1, lyrics: "a\nb", createdAt: at }], _count: { versions: 1, audios: 0 } }));
        patch(Repo, "create", create);

        const result = await Songs.create(actor, { title: " New song ", styles: ["Pop", "Rock"], lyrics: "a\r\nb" });

        expect(create.mock.calls[0]).toEqual([USER, { title: "New song", styles: ["Pop", "Rock"], lyrics: "a\nb" }] as never);
        expect(result).toMatchObject({ versionNumber: 1, lyrics: "a\nb" });
    });
});

describe("update", () => {
    const writes = (current: Row | null = row()) => {
        inTransaction();
        const findById = mock(async () => current);
        const createVersion = mock(async () => ({}));
        const update = mock<(id: string, data: Record<string, unknown>, db?: unknown) => Promise<Row>>(async () => row());
        patch(Repo, "findById", findById);
        patch(Repo, "createVersion", createVersion);
        patch(Repo, "update", update);
        return { findById, createVersion, update };
    };

    it("saves changed lyrics as the next version, inside the transaction", async () => {
        const { findById, createVersion, update } = writes();

        await Songs.update(actor, { id: SONG, lyrics: "new words" });

        expect(findById.mock.calls[0]).toEqual([USER, SONG, DB] as never);
        expect(createVersion.mock.calls[0]).toEqual([SONG, 3, "new words", DB] as never);
        expect(update.mock.calls[0]).toEqual([SONG, { title: undefined, styles: undefined }, DB] as never);
    });

    it("keeps one version when the lyrics did not change (line breaks aside)", async () => {
        const { createVersion } = writes();
        await Songs.update(actor, { id: SONG, lyrics: "line one\r\nline two\n" });
        expect(createVersion).not.toHaveBeenCalled();
    });

    it("changes name and styles without a new version; an empty list removes every style", async () => {
        const { createVersion, update } = writes();
        await Songs.update(actor, { id: SONG, title: " Renamed ", styles: [] });
        expect(createVersion).not.toHaveBeenCalled();
        expect(update.mock.calls[0]?.[1]).toEqual({ title: "Renamed", styles: [] });
    });

    it("refuses a song that is not the caller's before writing", async () => {
        const { createVersion, update } = writes(null);
        expect(await errorOf(Songs.update(actor, { id: SONG, lyrics: "x" }))).toMatchObject({ code: "NOT_FOUND" });
        expect(createVersion).not.toHaveBeenCalled();
        expect(update).not.toHaveBeenCalled();
    });
});

describe("remove", () => {
    it("moves the caller's song (also one with audio files) to the trash and hands back the item for Undo", async () => {
        const trash = mock(async () => "trash-1" as string | null);
        patch(TrashServices, "trash", trash);
        expect(await Songs.remove(actor, SONG)).toEqual({ id: SONG, trashItemId: "trash-1" });
        expect(trash.mock.calls).toEqual([[USER, "song", SONG]] as never);
    });

    it("answers NOT_FOUND, in the user's language, when the trash finds nothing of this user", async () => {
        patch(TrashServices, "trash", async () => null);
        expect(await errorOf(Songs.remove({ ...actor, locale: "lo" }, SONG))).toMatchObject({ code: "NOT_FOUND", message: "ບໍ່ພົບເພງ." });
    });
});

describe("importMany", () => {
    it("creates every song in one transaction with a longer timeout", async () => {
        const transaction = inTransaction();
        let n = 0;
        const create = mock<(userId: string, data: Record<string, unknown>, db?: unknown) => Promise<Row>>(async (_u, data) =>
            row({ id: `s${++n}`, title: String(data.title) }));
        patch(Repo, "create", create);

        const result = await Songs.importMany(actor, {
            songs: [
                { title: "One", styles: ["Pop"], lyrics: "a" },
                { title: "Two", styles: [], lyrics: "b\r\nc" },
            ],
        });

        expect(result).toEqual({ count: 2, items: [{ id: "s1", title: "One" }, { id: "s2", title: "Two" }] });
        expect(create.mock.calls).toEqual([
            [USER, { title: "One", styles: ["Pop"], lyrics: "a" }, DB],
            [USER, { title: "Two", styles: [], lyrics: "b\nc" }, DB],
        ] as never);
        expect(transaction.mock.calls[0]?.[1]).toBe(30_000);
    });

    it("saves nothing when one song fails (the transaction rolls back)", async () => {
        inTransaction();
        patch(Repo, "create", async () => {
            throw new Error("db down");
        });
        expect((await errorOf(Songs.importMany(actor, { songs: [{ title: "One", styles: [], lyrics: "a" }] })))?.message).toBe("db down");
    });
});

describe("setCover", () => {
    const covers = (current: Row | null = row()) => {
        const order: string[] = [];
        const transaction = mock(async (handler: (db: unknown) => unknown) => {
            order.push("transaction");
            return handler(DB);
        });
        patch(Repo, "transaction", transaction);
        patch(Repo, "findById", async () => current);
        const verifyUpload = mock<(...args: unknown[]) => Promise<unknown>>(async () => {
            order.push("verify");
            return { format: "jpg", sizeBytes: 1000, width: 10, height: 10 };
        });
        const markReady = mock<(id: string, data: unknown, db?: unknown) => Promise<void>>(async () => undefined);
        const release = mock<(ids: string[], db?: unknown) => Promise<void>>(async () => undefined);
        const setCover = mock<(id: string, assetId: string | null, db?: unknown) => Promise<Row>>(async () => row());
        patch(MediaServices, "verifyUpload", verifyUpload);
        patch(MediaServices, "markReady", markReady);
        patch(MediaServices, "release", release);
        patch(Repo, "setCover", setCover);
        return { order, verifyUpload, markReady, release, setCover, transaction };
    };

    it("checks the upload with storage before the transaction, then saves it and links it", async () => {
        const { order, verifyUpload, markReady, setCover, release } = covers();
        await Songs.setCover(actor, { id: SONG, assetId: ASSET });
        expect(order).toEqual(["verify", "transaction"]);
        expect(verifyUpload.mock.calls[0]).toEqual([actor, ASSET, "SONG_COVER", { songId: SONG }] as never);
        expect(markReady.mock.calls[0]).toEqual([ASSET, { format: "jpg", sizeBytes: 1000, width: 10, height: 10 }, DB] as never);
        expect(setCover.mock.calls[0]).toEqual([SONG, ASSET, DB] as never);
        expect(release).not.toHaveBeenCalled();
    });

    it("releases the previous cover when it is replaced", async () => {
        const { release } = covers(row({ coverAsset: { id: OLD_ASSET, storageKey: "k" } }));
        await Songs.setCover(actor, { id: SONG, assetId: ASSET });
        expect(release.mock.calls[0]).toEqual([[OLD_ASSET], DB] as never);
    });

    it("removes the cover with null, without asking storage", async () => {
        const { verifyUpload, release, setCover } = covers(row({ coverAsset: { id: OLD_ASSET, storageKey: "k" } }));
        await Songs.setCover(actor, { id: SONG, assetId: null });
        expect(verifyUpload).not.toHaveBeenCalled();
        expect(release.mock.calls[0]).toEqual([[OLD_ASSET], DB] as never);
        expect(setCover.mock.calls[0]).toEqual([SONG, null, DB] as never);
    });

    it("does nothing when the cover is already that image", async () => {
        const { verifyUpload, transaction } = covers(row({ coverAsset: { id: ASSET, storageKey: "k" } }));
        await Songs.setCover(actor, { id: SONG, assetId: ASSET });
        expect(verifyUpload).not.toHaveBeenCalled();
        expect(transaction).not.toHaveBeenCalled();
    });

    it("refuses a song that is not the caller's before touching the upload", async () => {
        const { verifyUpload } = covers(null);
        expect(await errorOf(Songs.setCover(actor, { id: SONG, assetId: ASSET }))).toMatchObject({ code: "NOT_FOUND" });
        expect(verifyUpload).not.toHaveBeenCalled();
    });

    it("links nothing when the upload is refused", async () => {
        const { verifyUpload, setCover } = covers();
        verifyUpload.mockImplementation(async () => {
            throw Object.assign(new Error("The uploaded file is not an accepted image or is too large."), { code: "BAD_REQUEST" });
        });
        expect((await errorOf(Songs.setCover(actor, { id: SONG, assetId: ASSET })))?.code).toBe("BAD_REQUEST");
        expect(setCover).not.toHaveBeenCalled();
    });
});
