import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ MusicUploadServices: Upload, songTitleOfFile }, { MusicUploadRepository: Repo }, { MediaServices: Media }, { TrashServices }] = await Promise.all([
    import("./upload.services"),
    import("./upload.repository"),
    import("@/server/modules/media/media.services"),
    import("@/server/modules/settings/trash/trash.services"),
]);

const { patch, restore } = createPatcher();
afterEach(restore);

const actor = { userId: "u", locale: "en" as const };
const input = { assetId: "f", songId: "s", kind: "MASTER" as const, title: "", isPrimary: false };
const ready = { format: "mp3", sizeBytes: 10, width: null, height: null, durationSeconds: 61 };

const stub = () => {
    const calls: string[] = [];
    const step = (name: string, result: unknown) => mock(async () => {
        calls.push(name);
        return result;
    });
    const row = {
        id: "a", kind: "MASTER", title: null, isPrimary: false, createdAt: new Date(0), version: null,
        asset: { fileName: "master.mp3", sizeBytes: 10n, durationSeconds: 61 }, song: { id: "s", title: "Song", coverAsset: null },
    };
    const create = step("create", row);
    const verify = step("verify", ready);
    const markReady = step("markReady", undefined);
    const release = step("release", undefined);
    patch(Repo, "transaction", async (run: (db: unknown) => unknown) => run("db"));
    patch(Repo, "findOwnSong", async () => ({ id: "s" }));
    patch(Repo, "findVersion", async () => ({ id: "v" }));
    patch(Repo, "clearPrimary", step("clearPrimary", { count: 1 }));
    const createSong = step("createSong", { id: "new" });
    patch(Repo, "findFileName", async (userId: string) => (userId === "u" ? { fileName: "dj part 5.final.mp3" } : null));
    patch(Repo, "createSong", createSong);
    patch(Repo, "create", create);
    patch(Media, "verifyUpload", verify);
    patch(Media, "markReady", markReady);
    patch(Media, "release", release);
    return { calls, create, createSong, verify, markReady, release };
};

describe("confirming an upload", () => {
    it("checks the stored file, then adds it to the caller's song", async () => {
        const { calls, create, verify, markReady } = stub();
        expect(await Upload.confirm(actor, input)).toMatchObject({ id: "a", title: "master.mp3", sizeBytes: 10, durationSeconds: 61 });
        expect(calls).toEqual(["verify", "markReady", "create"]);
        expect(verify.mock.calls[0] as unknown).toEqual([actor, "f", "SONG_AUDIO"]);
        expect(markReady.mock.calls[0] as unknown).toEqual(["f", ready, "db"]);
        expect(create.mock.calls[0] as unknown).toEqual([
            { userId: "u", songId: "s", versionId: null, assetId: "f", kind: "MASTER", title: null, isPrimary: false }, "db",
        ]);
    });

    it("replaces the song's earlier primary audio", async () => {
        const { calls } = stub();
        await Upload.confirm(actor, { ...input, isPrimary: true });
        expect(calls).toEqual(["verify", "markReady", "clearPrimary", "create"]);
    });

    it("refuses someone else's song and a version of another song before asking storage", async () => {
        const { calls } = stub();
        patch(Repo, "findVersion", async () => null);
        expect(await errorOf(Upload.confirm(actor, { ...input, versionId: "v" }))).toMatchObject({ code: "NOT_FOUND" });
        patch(Repo, "findOwnSong", async () => null);
        expect(await errorOf(Upload.confirm(actor, input))).toMatchObject({ code: "NOT_FOUND" });
        expect(calls).toEqual([]);
    });
});

describe("confirming an upload without a song", () => {
    const { songId: _none, ...file } = input;

    it("makes a song named after the file, with this audio as its primary one", async () => {
        const { calls, create, createSong } = stub();
        await Upload.confirm(actor, file);
        expect(calls).toEqual(["verify", "markReady", "createSong", "create"]);
        expect(createSong.mock.calls as unknown).toEqual([["u", "dj part 5.final", "db"]]);
        expect(create.mock.calls[0] as unknown).toEqual([
            { userId: "u", songId: "new", versionId: null, assetId: "f", kind: "MASTER", title: null, isPrimary: true }, "db",
        ]);
    });

    it("names the song after the title when one was written", async () => {
        const { createSong } = stub();
        await Upload.confirm(actor, { ...file, title: "The Battle of Destiny" });
        expect(createSong.mock.calls as unknown).toEqual([["u", "The Battle of Destiny", "db"]]);
    });

    it("leaves no song behind when storage refuses the file or it cannot be saved", async () => {
        const { calls, createSong } = stub();
        patch(Media, "verifyUpload", async () => { throw new Error("refused"); });
        expect(await errorOf(Upload.confirm(actor, file))).toMatchObject({ message: "refused" });
        expect(calls).toEqual([]);

        // Saved in the transaction of the audio, so the database takes the song back when that fails.
        patch(Media, "verifyUpload", async () => ready);
        patch(Repo, "create", async () => { throw new Error("not saved"); });
        let rolledBack = false;
        patch(Repo, "transaction", async (run: (db: unknown) => Promise<unknown>) => run("tx").catch((error) => { rolledBack = true; throw error; }));
        expect(await errorOf(Upload.confirm(actor, file))).toMatchObject({ message: "not saved" });
        expect(rolledBack).toBe(true);
        expect((createSong.mock.calls[0] as unknown[])[2]).toBe("tx");
    });

    it("never uses another user's file, and refuses a version without its song", async () => {
        const { calls } = stub();
        expect(await errorOf(Upload.confirm({ ...actor, userId: "x" }, file))).toMatchObject({ code: "NOT_FOUND" });
        expect(calls).not.toContain("createSong");
        calls.length = 0;
        expect(await errorOf(Upload.confirm(actor, { ...file, versionId: "v" }))).toMatchObject({ code: "NOT_FOUND" });
        expect(calls).toEqual([]);
    });
});

describe("songTitleOfFile", () => {
    it("leaves out only the extension, and never answers an empty or too long name", () => {
        expect(songTitleOfFile("ດີເຈ 5 (meng loves houa).MP3")).toBe("ດີເຈ 5 (meng loves houa)");
        expect(songTitleOfFile(".mp3")).toBe(".mp3");
        expect(songTitleOfFile(`${"a".repeat(200)}.wav`)).toBe("a".repeat(150));
        expect(songTitleOfFile(`${"a".repeat(149)}🎵.wav`)).toBe("a".repeat(149));
    });
});

describe("remove", () => {
    it("moves the caller's audio file to the trash and hands back the item for Undo", async () => {
        const trash = mock(async () => "trash-1" as string | null);
        patch(TrashServices, "trash", trash);
        expect(await Upload.remove(actor, "a")).toEqual({ id: "a", trashItemId: "trash-1" });
        expect(trash.mock.calls).toEqual([["u", "audio", "a"]] as never);
    });

    it("answers NOT_FOUND, in the user's language, when the trash finds nothing of this user", async () => {
        patch(TrashServices, "trash", async () => null);
        expect(await errorOf(Upload.remove({ ...actor, locale: "lo" }, "a"))).toMatchObject({ code: "NOT_FOUND", message: "ບໍ່ພົບໄຟລ໌ສຽງ." });
    });
});
