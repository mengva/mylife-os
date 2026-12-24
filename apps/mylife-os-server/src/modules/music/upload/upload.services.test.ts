import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ MusicUploadServices: Upload }, { MusicUploadRepository: Repo }, { MediaServices: Media }] = await Promise.all([
    import("./upload.services"),
    import("./upload.repository"),
    import("@/server/modules/media/media.services"),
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
    patch(Repo, "create", create);
    patch(Repo, "delete", step("delete", { id: "a" }));
    patch(Media, "verifyUpload", verify);
    patch(Media, "markReady", markReady);
    patch(Media, "release", release);
    return { calls, create, verify, markReady, release };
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

describe("deleting an audio file", () => {
    it("deletes the row first, then releases its stored file", async () => {
        const { calls, release } = stub();
        patch(Repo, "findOwnAudio", async () => ({ id: "a", assetId: "f" }));
        expect(await Upload.remove(actor, "a")).toEqual({ id: "a" });
        expect(calls).toEqual(["delete", "release"]);
        expect(release.mock.calls[0] as unknown).toEqual([["f"], "db"]);
    });

    it("answers not found for someone else's audio", async () => {
        const { calls } = stub();
        patch(Repo, "findOwnAudio", async () => null);
        expect(await errorOf(Upload.remove(actor, "a"))).toMatchObject({ code: "NOT_FOUND" });
        expect(calls).toEqual([]);
    });
});
