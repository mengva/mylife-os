import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ MusicVersionsServices: Versions }, { MusicVersionsRepository: Repo }] = await Promise.all([
    import("./versions.services"),
    import("./versions.repository"),
]);

const { patch, restore } = createPatcher();
afterEach(restore);

const actor = { userId: "u", locale: "en" as const };

/** Runs the transaction directly and records what is written. */
const stub = (song: unknown) => {
    const create = mock(async (data: { versionNumber: number }) => ({ id: "v", versionNumber: data.versionNumber }));
    const touch = mock(async () => ({ id: "s" }));
    patch(Repo, "transaction", async (run: (db: unknown) => unknown) => run({}));
    patch(Repo, "findLatest", async () => song);
    patch(Repo, "create", create);
    patch(Repo, "touchSong", touch);
    return { create, touch };
};

describe("song versions", () => {
    it("lists the versions with their linked audio", async () => {
        patch(Repo, "findSongVersions", async () => ({
            id: "s", title: "Song", styles: ["Pop"], coverAsset: null,
            versions: [{
                id: "v2", versionNumber: 2, lyrics: "b", note: null, createdAt: new Date(0),
                audios: [{ id: "a", kind: "DEMO", title: " ", asset: { fileName: "demo.mp3", durationSeconds: 60, sizeBytes: 10n } }],
            }],
        }));
        expect(await Versions.list(actor, "s")).toEqual({
            song: { id: "s", title: "Song", styles: ["Pop"], coverUrl: null },
            versions: [{
                id: "v2", versionNumber: 2, lyrics: "b", note: null, createdAt: "1970-01-01T00:00:00.000Z",
                audios: [{ id: "a", kind: "DEMO", title: "demo.mp3", durationSeconds: 60, sizeBytes: 10 }],
            }],
        });
    });

    it("answers not found for someone else's song", async () => {
        patch(Repo, "findSongVersions", async () => null);
        expect(await errorOf(Versions.list(actor, "s"))).toMatchObject({ code: "NOT_FOUND" });
        const { create } = stub(null);
        expect(await errorOf(Versions.create(actor, { songId: "s", lyrics: "a" }))).toMatchObject({ code: "NOT_FOUND" });
        expect(create).not.toHaveBeenCalled();
    });

    it("saves the next number and marks the song as changed", async () => {
        const { create, touch } = stub({ id: "s", versions: [{ versionNumber: 3, lyrics: "old" }] });
        expect(await Versions.create(actor, { songId: "s", lyrics: "new\r\nline ", note: "" })).toEqual({ id: "v", versionNumber: 4 });
        expect(create.mock.calls[0]![0] as unknown).toEqual({ songId: "s", versionNumber: 4, lyrics: "new\nline", note: null });
        expect(touch).toHaveBeenCalledTimes(1);
    });

    it("refuses lyrics equal to the latest version", async () => {
        const { create } = stub({ id: "s", versions: [{ versionNumber: 3, lyrics: "same\nline" }] });
        expect(await errorOf(Versions.create(actor, { songId: "s", lyrics: "same\r\nline" }))).toMatchObject({ code: "CONFLICT" });
        expect(create).not.toHaveBeenCalled();
    });

    it("explains when another save took the number", async () => {
        stub({ id: "s", versions: [] });
        patch(Repo, "create", async () => {
            throw Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
        });
        expect(await errorOf(Versions.create(actor, { songId: "s", lyrics: "a" }))).toMatchObject({ code: "CONFLICT" });
    });
});
