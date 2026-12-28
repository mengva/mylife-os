import { describe, expect, it } from "bun:test";
import { errorOf, fakeDb } from "./trash.test.utils";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ songHandler, playlistHandler, audioHandler }, { contactHandler }, { TRASH_HANDLERS }, { readSnapshot, writeSnapshot, SNAPSHOT_VERSION }, { getSettingsMessage }, { TRASH_ENTITIES, TRASH_RETENTION_DAYS }, { DELETED_MEDIA_RETENTION_MS }] =
    await Promise.all([
        import("./trash.handlers.music"),
        import("./trash.handlers.finance"),
        import("./trash.handlers"),
        import("./trash.snapshot"),
        import("@/server/locales/settings/locale.settings"),
        import("@workspace/shared/schema/settings"),
        import("@/server/modules/media/media.utils"),
    ]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "lo" as const, ipAddress: null, userAgent: null };
const at = new Date("2026-12-01T00:00:00.000Z");

type Where = { where: { id: { in: string[] } } };
/** Answers a findMany by ids with those that are in `ids`. */
const only = (...ids: string[]) => (args: Record<string, unknown>) =>
    (args as unknown as Where).where.id.in.filter((id) => ids.includes(id)).map((id) => ({ id }));
/** What the trash really does between a delete and a restore: the rows go through JSON. */
const stored = <T,>(snapshot: T): T => readSnapshot(JSON.parse(JSON.stringify(writeSnapshot(snapshot))), SNAPSHOT_VERSION) as T;
const conflict = (key: Parameters<typeof getSettingsMessage>[1]) => ({ code: "CONFLICT", message: getSettingsMessage("lo", key) });

const song = {
    id: "s1", userId: USER, title: "ດອກຈຳປາ", language: "LO", status: "IDEA", genre: "Ballad, Khaen", styles: ["Ballad", "Khaen"], mood: null,
    bpm: 90, musicKey: null, description: null, coverAssetId: "cover", folderId: "f1", isFavorite: true, createdAt: at, updatedAt: at,
};
const versions = [1, 2].map((n) => ({ id: `v${n}`, songId: "s1", versionNumber: n, lyrics: `text ${n}`, note: null, createdAt: at }));
const audio = (id: string, extra: object = {}) => ({
    id, userId: USER, songId: "s1", versionId: "v2", assetId: `file-${id}`, kind: "MASTER", title: null, isPrimary: false, createdAt: at, ...extra,
});
const place = (id: string, playlistId: string, audioId: string, position: number) => ({ id, playlistId, audioId, position, addedAt: at });
const journals = [{ journalId: "j1", songId: "s1", createdAt: at }, { journalId: "j2", songId: "s1", createdAt: at }];
const listen = (id: string) => ({
    id, userId: USER, songId: "s1", status: "COMPLETED", startedAt: at, endedAt: null, lastPosition: 0, duration: 60, completionRate: 98.5,
    source: "LIBRARY", sourceId: null, device: "WEB", createdAt: at, updatedAt: at,
});

const captureSong = async (listens = [listen("h1")]) => {
    const audios = [
        { ...audio("a1", { isPrimary: true }), playlistItems: [place("i1", "p1", "a1", 0)] },
        { ...audio("a2"), playlistItems: [place("i2", "p1", "a2", 4), place("i3", "p2", "a2", 1)] },
    ];
    const fake = fakeDb({ "song.findFirst": () => ({ ...song, versions, audios, journals, listeningHistories: listens }) });
    return { fake, captured: (await songHandler.capture(fake.db, USER, "s1"))! };
};
const songSnapshot = async (listens?: ReturnType<typeof listen>[]) => stored((await captureSong(listens)).captured.snapshot);
const ALL_FILES = only("cover", "file-a1", "file-a2");

describe("trash: every kind", () => {
    it("has a handler that knows its own name", () => {
        for (const entity of TRASH_ENTITIES) expect(TRASH_HANDLERS[entity].entity).toBe(entity);
    });

    it("keeps released files longer than the trash keeps items", () => {
        expect(DELETED_MEDIA_RETENTION_MS).toBeGreaterThan(TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000);
    });
});

describe("trash: song", () => {
    it("deletes only the user's song and releases its cover and audio files, without removing them", async () => {
        const { fake, captured } = await captureSong();
        expect(fake.args("song.findFirst")[0]).toMatchObject({ where: { id: "s1", userId: USER } });
        expect(fake.writes()).toEqual(["song.delete", "mediaAsset.updateMany"]);
        expect(fake.args("mediaAsset.updateMany")[0]).toMatchObject({
            where: { id: { in: ["cover", "file-a1", "file-a2"] } }, data: { status: "DELETED" },
        });
        expect(captured.summary).toEqual({ title: "ດອກຈຳປາ", genre: "Ballad, Khaen", versionCount: 2, audioCount: 2 });
        expect(captured.snapshot.audios[0]).not.toHaveProperty("playlistItems");
    });

    it("brings back the cover, lyrics, audio files, playlist places, journal links and listening history", async () => {
        const fake = fakeDb({
            "mediaAsset.findMany": ALL_FILES,
            "playlist.updateMany": () => ({ count: 1 }),
            "dailyJournal.findMany": only("j1", "j2"),
            "songFolder.findFirst": () => ({ id: "f1" }),
        });
        await songHandler.restore(fake.db, actor, await songSnapshot());

        expect(fake.args("mediaAsset.updateMany")[0]).toMatchObject({ data: { status: "READY", deletedAt: null } });
        expect(fake.args("song.create")[0]).toEqual({ data: song });
        expect(fake.args("songFolder.findFirst")[0]).toMatchObject({ where: { id: "f1", userId: USER } });
        expect(fake.args("songVersion.createMany")[0]).toEqual({ data: versions });
        expect(fake.args("songAudio.createMany")[0]).toEqual({ data: [audio("a1", { isPrimary: true }), audio("a2")] });
        expect(fake.args("playlistItem.createMany")).toEqual([
            { data: [place("i1", "p1", "a1", 0), place("i2", "p1", "a2", 4)], skipDuplicates: true },
            { data: [place("i3", "p2", "a2", 1)], skipDuplicates: true },
        ]);
        expect(fake.args("journalSong.createMany")[0]).toEqual({ data: journals, skipDuplicates: true });
        expect(fake.args("listeningHistory.createMany")).toEqual([{ data: [listen("h1")] }]);
        // Parents first, or the foreign keys would refuse the rows.
        const order = fake.writes().filter((name) => name.includes("create"));
        expect(order.slice(0, 3)).toEqual(["song.create", "songVersion.createMany", "songAudio.createMany"]);
    });

    it("leaves out playlists and journal entries deleted since, and files gone from storage", async () => {
        const fake = fakeDb({
            "mediaAsset.findMany": only("file-a2"), // the cover and the first audio are gone
            "playlist.updateMany": (args) => ({ count: (args.where as { id: string }).id === "p2" ? 1 : 0 }),
            "dailyJournal.findMany": only("j2"),
        });
        await songHandler.restore(fake.db, actor, await songSnapshot());

        expect(fake.args("song.create")[0]).toMatchObject({ data: { id: "s1", coverAssetId: null } });
        expect(fake.args("songAudio.createMany")[0]).toEqual({ data: [audio("a2")] });
        expect(fake.args("playlist.updateMany")[0]).toMatchObject({ where: { userId: USER } });
        expect(fake.args("playlistItem.createMany")).toEqual([{ data: [place("i3", "p2", "a2", 1)], skipDuplicates: true }]);
        expect(fake.args("journalSong.createMany")[0]).toMatchObject({ data: [journals[1]] });
    });

    it("comes back in no folder when its folder was deleted since, or when it was deleted before folders existed", async () => {
        const gone = fakeDb({ "mediaAsset.findMany": ALL_FILES, "songFolder.findFirst": () => null });
        const snapshot = await songSnapshot();
        await songHandler.restore(gone.db, actor, snapshot);
        expect(gone.args("song.create")[0]).toMatchObject({ data: { id: "s1", folderId: null } });

        const old = fakeDb({ "mediaAsset.findMany": ALL_FILES });
        const { folderId: _folderId, ...before } = snapshot.song;
        await songHandler.restore(old.db, actor, { ...snapshot, song: before as never });
        expect(old.args("songFolder.findFirst")).toEqual([]);
        expect(old.args("song.create")[0]).toMatchObject({ data: { id: "s1", folderId: null } });
    });

    it("moves a track to the end when its place was taken meanwhile, so positions stay unique", async () => {
        const fake = fakeDb({
            "mediaAsset.findMany": ALL_FILES,
            "playlist.updateMany": () => ({ count: 1 }),
            "playlistItem.findMany": (args) => ((args.where as { playlistId: string }).playlistId === "p1" ? [{ position: 0 }, { position: 9 }] : []),
        });
        await songHandler.restore(fake.db, actor, await songSnapshot());
        expect(fake.args("playlistItem.createMany")[0]).toMatchObject({ data: [{ id: "i1", position: 10 }, { id: "i2", position: 4 }] });
    });

    it("writes a long listening history in parts and loses none", async () => {
        const listens = Array.from({ length: 4500 }, (_, n) => listen(`h${n}`));
        const fake = fakeDb({ "mediaAsset.findMany": ALL_FILES });
        await songHandler.restore(fake.db, actor, await songSnapshot(listens));
        const parts = fake.args("listeningHistory.createMany").map((args) => args.data as { id: string }[]);
        expect(parts.map((part) => part.length)).toEqual([2000, 2000, 500]);
        expect(new Set(parts.flat().map((entry) => entry.id)).size).toBe(4500);
    });

    it("restores a song without anything else", async () => {
        const fake = fakeDb();
        const bare = { ...song, coverAssetId: null };
        await songHandler.restore(fake.db, actor, { song: bare, versions: [], audios: [], playlistItems: [], journals: [], listeningHistories: [] } as never);
        expect(fake.writes()).toEqual(["song.create"]);
    });
});

describe("trash: playlist", () => {
    const playlist = { id: "p1", userId: USER, name: "Run", description: null, createdAt: at, updatedAt: at };
    const items = [place("i1", "p1", "a1", 0), place("i2", "p1", "a2", 3)];
    const capture = async () => {
        const fake = fakeDb({ "playlist.findFirst": () => ({ ...playlist, items }) });
        return { fake, captured: (await playlistHandler.capture(fake.db, USER, "p1"))! };
    };

    it("deletes only the playlist; the audio files stay", async () => {
        const { fake, captured } = await capture();
        expect(fake.args("playlist.findFirst")[0]).toMatchObject({ where: { id: "p1", userId: USER } });
        expect(fake.writes()).toEqual(["playlist.delete"]);
        expect(captured.summary).toEqual({ name: "Run", trackCount: 2 });
    });

    it("comes back in the same order, without audio files deleted since", async () => {
        const { captured } = await capture();
        const whole = fakeDb({ "songAudio.findMany": only("a1", "a2") });
        await playlistHandler.restore(whole.db, actor, stored(captured.snapshot));
        expect(whole.args("playlist.create")[0]).toEqual({ data: playlist });
        expect(whole.args("playlistItem.createMany")[0]).toEqual({ data: items });

        const partly = fakeDb({ "songAudio.findMany": only("a2") });
        await playlistHandler.restore(partly.db, actor, stored(captured.snapshot));
        expect(partly.args("songAudio.findMany")[0]).toMatchObject({ where: { userId: USER } });
        expect(partly.args("playlistItem.createMany")[0]).toEqual({ data: [items[1]] });
    });

    it("is refused when another playlist has the name, whatever its letter case", async () => {
        const fake = fakeDb({ "playlist.findFirst": () => ({ id: "p9" }) });
        const error = await errorOf(playlistHandler.restore(fake.db, actor, { playlist, items } as never));
        expect(error).toMatchObject(conflict("trashRestorePlaylistExists"));
        expect(fake.args("playlist.findFirst")[0]).toMatchObject({ where: { userId: USER, name: { equals: "Run", mode: "insensitive" } } });
        expect(fake.writes()).toEqual([]);
    });
});

describe("trash: audio file", () => {
    const main = audio("a1", { isPrimary: true });
    const places = [place("i1", "p1", "a1", 2)];
    const snapshot = { audio: main, playlistItems: places } as never;
    const alive = {
        "song.findFirst": () => ({ id: "s1" }),
        "songVersion.findFirst": () => ({ id: "v2" }),
        "mediaAsset.findMany": only("file-a1"),
        "playlist.updateMany": () => ({ count: 1 }),
    };

    it("releases the stored file and shows the file name when it has no title", async () => {
        const fake = fakeDb({
            "songAudio.findFirst": () => ({ ...main, playlistItems: places, song: { title: "Song" }, asset: { fileName: "demo.mp3", durationSeconds: 61 } }),
        });
        const captured = await audioHandler.capture(fake.db, USER, "a1");
        expect(fake.args("songAudio.findFirst")[0]).toMatchObject({ where: { id: "a1", userId: USER } });
        expect(fake.writes()).toEqual(["songAudio.delete", "mediaAsset.updateMany"]);
        expect(fake.args("mediaAsset.updateMany")[0]).toMatchObject({ where: { id: { in: ["file-a1"] } }, data: { status: "DELETED" } });
        expect(captured?.summary).toEqual({ title: "demo.mp3", songTitle: "Song", durationSeconds: 61 });
        expect(stored(captured!.snapshot)).toEqual({ audio: main, playlistItems: places } as never);
    });

    it("comes back to its song and playlists as the main audio", async () => {
        const fake = fakeDb(alive);
        await audioHandler.restore(fake.db, actor, snapshot);
        expect(fake.args("songAudio.create")[0]).toEqual({ data: main });
        expect(fake.args("playlistItem.createMany")[0]).toEqual({ data: places, skipDuplicates: true });
    });

    it("does not replace a main audio chosen since", async () => {
        const fake = fakeDb({ ...alive, "songAudio.findFirst": () => ({ id: "a7" }) });
        await audioHandler.restore(fake.db, actor, snapshot);
        expect(fake.args("songAudio.create")[0]).toMatchObject({ data: { isPrimary: false } });
    });

    it("is refused without its song, or when the file is gone from storage", async () => {
        const noSong = fakeDb({ ...alive, "song.findFirst": () => null });
        expect(await errorOf(audioHandler.restore(noSong.db, actor, snapshot))).toMatchObject(conflict("trashRestoreAudioSongMissing"));
        expect(noSong.args("song.findFirst")[0]).toMatchObject({ where: { id: "s1", userId: USER } });
        expect(noSong.writes()).toEqual([]);

        const noFile = fakeDb({ ...alive, "mediaAsset.findMany": () => [] });
        expect(await errorOf(audioHandler.restore(noFile.db, actor, snapshot))).toMatchObject(conflict("trashRestoreAudioFileMissing"));
        expect(noFile.names()).not.toContain("songAudio.create");
    });
});

describe("trash: contact", () => {
    const contact = {
        id: "c1", userId: USER, name: "Noy", nickname: "N", phone: "+8562012345678", email: null, note: null, avatarAssetId: "photo",
        isActive: true, createdAt: at, updatedAt: at,
    };
    const snapshot = { contact, debtIds: ["d1", "d2"] } as never;

    it("deletes only the contact, releases its photo and remembers its debts", async () => {
        const fake = fakeDb({ "contact.findFirst": () => contact, "debt.findMany": () => [{ id: "d1" }, { id: "d2" }] });
        const captured = await contactHandler.capture(fake.db, USER, "c1");
        expect(fake.args("contact.findFirst")[0]).toEqual({ where: { id: "c1", userId: USER } });
        expect(fake.writes()).toEqual(["contact.delete", "mediaAsset.updateMany"]);
        expect(fake.args("mediaAsset.updateMany")[0]).toMatchObject({ where: { id: { in: ["photo"] } }, data: { status: "DELETED" } });
        expect(captured?.summary).toEqual({ name: "Noy", nickname: "N", phone: "+8562012345678", debtCount: 2 });
        expect(stored(captured!.snapshot)).toEqual(snapshot);
    });

    it("comes back with its photo and is linked only to debts without another contact", async () => {
        const fake = fakeDb({ "mediaAsset.findMany": only("photo") });
        await contactHandler.restore(fake.db, actor, snapshot);
        expect(fake.args("contact.create")[0]).toEqual({ data: contact });
        expect(fake.args("debt.updateMany")).toEqual([
            { where: { id: { in: ["d1", "d2"] }, userId: USER, contactId: null }, data: { contactId: "c1" } },
        ]);
    });

    it("comes back without a photo gone from storage", async () => {
        const fake = fakeDb();
        await contactHandler.restore(fake.db, actor, snapshot);
        expect(fake.args("contact.create")[0]).toMatchObject({ data: { id: "c1", avatarAssetId: null } });
    });

    it("is refused when another contact has the name, whatever its letter case", async () => {
        const fake = fakeDb({ "contact.findFirst": () => ({ id: "c9" }) });
        expect(await errorOf(contactHandler.restore(fake.db, actor, snapshot))).toMatchObject(conflict("trashRestoreContactExists"));
        expect(fake.args("contact.findFirst")[0]).toMatchObject({ where: { userId: USER, name: { equals: "Noy", mode: "insensitive" } } });
        expect(fake.writes()).toEqual([]);
    });
});

describe("trash: another user's id", () => {
    it("finds nothing and deletes nothing", async () => {
        for (const handler of [songHandler, playlistHandler, audioHandler, contactHandler]) {
            const fake = fakeDb();
            expect(await handler.capture(fake.db, USER, "not-mine")).toBeNull();
            expect(fake.writes()).toEqual([]);
        }
    });
});
