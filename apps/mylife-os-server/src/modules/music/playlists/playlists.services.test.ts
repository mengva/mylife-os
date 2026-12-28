import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ MusicPlaylistsServices: Playlists }, { MusicPlaylistsRepository: Repo }, { PLAYLIST_MAX_AUDIOS }, { TrashServices }] = await Promise.all([
    import("./playlists.services"),
    import("./playlists.repository"),
    import("@workspace/shared/schema/music"),
    import("@/server/modules/settings/trash/trash.services"),
]);

const { patch, restore } = createPatcher();
afterEach(restore);

const actor = { userId: "u", locale: "en" as const };
const target = { playlistId: "p", audioId: "a" };

const item = (audioId: string, songId: string, durationSeconds: number | null) => ({
    audioId,
    audio: {
        kind: "DEMO", title: null, asset: { fileName: `${audioId}.mp3`, durationSeconds, storageKey: `app/audio/u/${audioId}` },
        song: { id: songId, title: songId, coverAsset: null },
    },
});

/** An own playlist whose changes run directly. */
const stubItems = (owned = true) => {
    const lock = mock(async () => ({ count: owned ? 1 : 0 }));
    const add = mock(async () => ({ id: "i" }));
    const setPosition = mock(async () => ({ id: "i" }));
    patch(Repo, "transaction", async (run: (db: unknown) => unknown) => run("db"));
    patch(Repo, "lock", lock);
    patch(Repo, "findOwnAudio", async () => ({ id: "a" }));
    patch(Repo, "findItem", async () => null);
    patch(Repo, "itemsInfo", async () => ({ count: 2, lastPosition: 7 }));
    patch(Repo, "addItem", add);
    patch(Repo, "setPosition", setPosition);
    return { lock, add, setPosition };
};

describe("reading playlists", () => {
    it("sums up the tracks, counting an unknown length as 0, with the first four for the cover", async () => {
        const items = [item("a1", "s1", 60), item("a2", "s2", null), item("a3", "s1", 30), item("a4", "s3", 1), item("a5", "s4", 1)];
        patch(Repo, "findAll", async () => [{ id: "p", name: "Run", description: null, items }]);
        const [playlist] = await Playlists.list(actor);
        expect(playlist).toMatchObject({ trackCount: 5, totalDurationSeconds: 92 });
        expect(playlist!.coverSongs.map((song) => song.id)).toEqual(["s1", "s2", "s1", "s3"]);
        expect(playlist).not.toHaveProperty("tracks");
    });

    it("gives the tracks in play order, each with the URL to play it from", async () => {
        const find = mock(async () => ({ id: "p", name: "Run", description: null, items: [item("a2", "s2", 30), item("a1", "s1", 60)] }));
        patch(Repo, "findById", find);
        const { tracks } = await Playlists.get(actor, "p");
        expect(find.mock.calls[0]).toEqual(["u", "p"] as never);
        // Without a title of its own, an audio is called like its song.
        expect(tracks.map(({ audioId, title, fileName }) => [audioId, title, fileName])).toEqual([["a2", "s2", "a2.mp3"], ["a1", "s1", "a1.mp3"]]);
        expect(tracks[0]!.streamUrl).toMatch(/^https:\/\/.*\/test-cloud\/video\/upload\/.*app\/audio\/u\/a2/);
    });

    it("answers not found for someone else's playlist", async () => {
        patch(Repo, "findById", async () => null);
        expect(await errorOf(Playlists.get(actor, "p"))).toMatchObject({ code: "NOT_FOUND" });
    });
});

describe("remove", () => {
    it("moves the caller's playlist to the trash and hands back the item for Undo", async () => {
        const trash = mock(async () => "trash-1" as string | null);
        patch(TrashServices, "trash", trash);
        expect(await Playlists.remove(actor, "p")).toEqual({ id: "p", trashItemId: "trash-1" });
        expect(trash.mock.calls).toEqual([["u", "playlist", "p"]] as never);
    });

    it("answers NOT_FOUND, in the user's language, when the trash finds nothing of this user", async () => {
        patch(TrashServices, "trash", async () => null);
        expect(await errorOf(Playlists.remove({ ...actor, locale: "lo" }, "p"))).toMatchObject({ code: "NOT_FOUND", message: "ບໍ່ພົບລາຍການເພງ." });
    });
});

describe("creating a playlist", () => {
    it("saves it for the caller, an empty description as none", async () => {
        const create = mock(async () => ({ id: "p", name: "Run" }));
        patch(Repo, "findByName", async () => null);
        patch(Repo, "create", create);
        await Playlists.create(actor, { name: "Run", description: "" });
        expect(create.mock.calls[0] as unknown).toEqual([{ userId: "u", name: "Run", description: null }]);
    });

    it("refuses a name that exists, also when it was saved at the same moment", async () => {
        patch(Repo, "findByName", async () => ({ id: "other" }));
        expect(await errorOf(Playlists.create(actor, { name: "run" }))).toMatchObject({ code: "CONFLICT" });
        patch(Repo, "findByName", async () => null);
        patch(Repo, "create", async () => {
            throw Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
        });
        expect(await errorOf(Playlists.create(actor, { name: "run" }))).toMatchObject({ code: "CONFLICT" });
    });
});

describe("changing the tracks", () => {
    it("adds an own audio after the last one", async () => {
        const { lock, add } = stubItems();
        expect(await Playlists.addAudio(actor, target)).toEqual(target);
        expect(lock.mock.calls[0] as unknown).toEqual(["u", "p", "db"]);
        expect(add.mock.calls[0] as unknown).toEqual(["p", "a", 8, "db"]);
    });

    it("refuses someone else's playlist or audio, a repeated audio and a full playlist", async () => {
        const { add } = stubItems(false);
        for (const call of [
            () => Playlists.addAudio(actor, target),
            () => Playlists.removeAudio(actor, target),
            () => Playlists.moveAudio(actor, { ...target, direction: "UP" }),
        ]) expect(await errorOf(call())).toMatchObject({ code: "NOT_FOUND" });

        patch(Repo, "lock", async () => ({ count: 1 }));
        patch(Repo, "findOwnAudio", async () => null);
        expect(await errorOf(Playlists.addAudio(actor, target))).toMatchObject({ code: "NOT_FOUND" });
        patch(Repo, "findOwnAudio", async () => ({ id: "a" }));
        patch(Repo, "itemsInfo", async () => ({ count: PLAYLIST_MAX_AUDIOS, lastPosition: 900 }));
        expect(await errorOf(Playlists.addAudio(actor, target))).toMatchObject({ code: "CONFLICT" });
        patch(Repo, "findItem", async () => ({ id: "i", position: 0 }));
        expect(await errorOf(Playlists.addAudio(actor, target))).toMatchObject({ code: "CONFLICT" });
        expect(add).not.toHaveBeenCalled();
    });

    it("swaps places with the neighbour, and does nothing at the end", async () => {
        const { setPosition } = stubItems();
        patch(Repo, "findItem", async () => ({ id: "i5", position: 5 }));
        patch(Repo, "findNeighbour", async () => ({ id: "i2", position: 2 }));
        await Playlists.moveAudio(actor, { ...target, direction: "UP" });
        expect(setPosition.mock.calls as unknown).toEqual([["i5", 2, "db"], ["i2", 5, "db"]]);

        patch(Repo, "findNeighbour", async () => null);
        await Playlists.moveAudio(actor, { ...target, direction: "UP" });
        expect(setPosition).toHaveBeenCalledTimes(2);
    });
});
