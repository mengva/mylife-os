import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ MusicLibraryServices: Library }, { MusicLibraryRepository: Repo }, { isValidSongLink }] = await Promise.all([
    import("./library.services"),
    import("./library.repository"),
    import("@/server/modules/media/media.songLink"),
]);

const { patch, restore } = createPatcher();
afterEach(restore);

const audio = {
    id: "a1", kind: "DEMO", title: null, isPrimary: false, createdAt: new Date(0), versionId: null,
    asset: { id: "file1", fileName: "demo.mp3", storageKey: "app/audio/u/a1", mimeType: "audio/mpeg", sizeBytes: 10n, durationSeconds: 60 },
    song: { id: "s1", title: "Song", genre: null }, version: null,
};

describe("library audio", () => {
    it("takes the file facts and the playback URL from the media asset", async () => {
        patch(Repo, "findAudios", async () => [[audio], 1] as never);
        const { items } = await Library.list({ userId: "u", locale: "en" }, { page: 1, limit: 20, sort: "newest" } as never);
        expect(items[0]).toMatchObject({ title: "Song", fileName: "demo.mp3", mimeType: "audio/mpeg", sizeBytes: 10, durationSeconds: 60 });
        expect(items[0]!.streamUrl).toContain("/test-cloud/video/upload/");
        expect(items[0]!.streamUrl).toContain("app/audio/u/a1");
        // The download is a link of its own, for the caller only.
        const url = new URL(items[0]!.downloadUrl, "https://app.test");
        expect(url.pathname).toBe("/media/songs/file1");
        expect(isValidSongLink("u", "file1", Object.fromEntries(url.searchParams))).toBe(true);
        expect(isValidSongLink("other", "file1", Object.fromEntries(url.searchParams))).toBe(false);
    });

    it("is called by its own title, or else like its song, so a renamed song shows its new name", async () => {
        patch(Repo, "findAudios", async () => [[{ ...audio, title: " Live " }, { ...audio, title: "  " }], 2] as never);
        const { items } = await Library.list({ userId: "u", locale: "en" }, { page: 1, limit: 20, sort: "newest" });
        expect(items.map((item) => item.title)).toEqual(["Live", "Song"]);
    });

    it("sums the duration over the files of the user's song audios", async () => {
        const { prisma } = await import("@/server/config/config.db");
        const aggregate = (async () => ({ _sum: { durationSeconds: 90 } })) as unknown;
        const calls: unknown[] = [];
        patch(prisma.mediaAsset, "aggregate", (async (args: unknown) => {
            calls.push(args);
            return (aggregate as () => Promise<unknown>)();
        }) as never);
        await Repo.sumDuration("u");
        expect(calls[0]).toEqual({ where: { songAudio: { is: { userId: "u" } } }, _sum: { durationSeconds: true } });
    });
});

describe("audio of one song", () => {
    it("asks only for the caller's files of that song", async () => {
        const find = mock(async () => [[audio], 1]);
        patch(Repo, "findAudios", find);
        await Library.list({ userId: "u", locale: "en" }, { songId: "s1", page: 1, limit: 20, sort: "newest" });
        expect(find.mock.calls[0]).toEqual(["u", { kind: undefined, search: undefined, songId: "s1" }, "newest", 0, 20] as never);
    });
});

describe("audio of one folder", () => {
    it("asks only for the caller's files of the songs in that folder", async () => {
        const { prisma } = await import("@/server/config/config.db");
        const wheres: unknown[] = [];
        patch(prisma, "$transaction", (async () => [[], 0]) as never);
        patch(prisma.songAudio, "count", (() => null) as never);
        patch(prisma.songAudio, "findMany", ((args: { where: unknown }) => void wheres.push(args.where)) as never);
        await Library.list({ userId: "u", locale: "en" }, { folderId: "f", page: 1, limit: 20, sort: "newest" });
        expect(wheres).toEqual([{ userId: "u", song: { folderId: "f" } }]);
    });
});

describe("recordListen", () => {
    const actor = { userId: "u", locale: "en" as const };
    const LISTEN = "99999999-9999-4999-8999-999999999999";
    const input = { audioId: "a1", source: "LIBRARY", status: "PAUSED", lastPosition: 30, listenedSeconds: 20 } as const;
    type Saved = Record<string, unknown> & { duration: number };

    /** A listening_histories table with the rules of the real queries. `foreign` ids belong to someone else. */
    const history = ({ length = 60 as number | null, foreign = [] as string[] } = {}) => {
        const rows = new Map<string, Saved>();
        const create = mock(async (data: Record<string, unknown>) => {
            const id = (data.id as string | undefined) ?? `h${rows.size + 1}`;
            if (rows.has(id) || foreign.includes(id)) throw Object.assign(new Error("unique"), { code: "P2002" });
            rows.set(id, { ...data, id, song: { id: "s1", title: "Song", genre: null } } as never);
            return rows.get(id);
        });
        const findAudioById = mock(async () => ({ id: "a1", songId: "s1", asset: { durationSeconds: length } }));
        patch(Repo, "findAudioById", findAudioById as never);
        patch(Repo, "createHistory", create as never);
        patch(Repo, "findListen", (async (_user: string, _song: string, id: string) => rows.get(id) ?? null) as never);
        patch(Repo, "continueListen", (async (_user: string, _song: string, id: string, data: Saved) => {
            const row = rows.get(id);
            if (!row || row.duration > data.duration) return { count: 0 };
            rows.set(id, { ...row, ...data });
            return { count: 1 };
        }) as never);
        return { rows, create, findAudioById };
    };

    it("saves where the listen ended, the seconds listened and the share of the song", async () => {
        const { rows, findAudioById } = history();
        expect(await Library.recordListen(actor, input)).toMatchObject({
            status: "PAUSED", lastPosition: 30, listenedSeconds: 20, completionRate: 50,
        });
        expect(findAudioById.mock.calls[0]).toEqual(["u", "a1"] as never);
        const [row] = [...rows.values()] as unknown as { userId: string; songId: string; startedAt: Date; endedAt: Date }[];
        expect(row).toMatchObject({ userId: "u", songId: "s1" });
        expect(row!.endedAt.getTime() - row!.startedAt.getTime()).toBe(20_000);
    });

    it("continues the same listen while the song plays, and counts it once", async () => {
        const { rows, create } = history();
        await Library.recordListen(actor, { ...input, listenId: LISTEN, status: "STOPPED", lastPosition: 15, listenedSeconds: 15 });
        const started = rows.get(LISTEN)!.startedAt;
        await Library.recordListen(actor, { ...input, listenId: LISTEN, status: "PAUSED", lastPosition: 30, listenedSeconds: 30 });
        const last = await Library.recordListen(actor, {
            ...input, listenId: LISTEN, status: "COMPLETED", lastPosition: 60, listenedSeconds: 60,
        });

        expect(last).toMatchObject({ id: LISTEN, status: "COMPLETED", lastPosition: 60, listenedSeconds: 60, completionRate: 100 });
        expect(create).toHaveBeenCalledTimes(1);
        expect(rows.size).toBe(1);
        expect(rows.get(LISTEN)!.startedAt).toBe(started);
    });

    it("keeps the newer save when an older one arrives late", async () => {
        history();
        await Library.recordListen(actor, { ...input, listenId: LISTEN, status: "COMPLETED", lastPosition: 60, listenedSeconds: 60 });
        expect(await Library.recordListen(actor, { ...input, listenId: LISTEN, listenedSeconds: 15 })).toMatchObject({
            status: "COMPLETED", listenedSeconds: 60,
        });
    });

    it("keeps two listens to the same song apart", async () => {
        const { rows } = history();
        await Library.recordListen(actor, { ...input, listenId: LISTEN });
        await Library.recordListen(actor, { ...input, listenId: "88888888-8888-4888-8888-888888888888" });
        expect(rows.size).toBe(2);
    });

    it("refuses a listen id of someone else and leaves theirs alone", async () => {
        const { rows } = history({ foreign: [LISTEN] });
        expect(await errorOf(Library.recordListen(actor, { ...input, listenId: LISTEN }))).toMatchObject({
            code: "NOT_FOUND", message: "This listen was not found.",
        });
        expect(rows.size).toBe(0);
    });

    it("answers NOT_FOUND for an audio file that is missing or not the caller's", async () => {
        const { create } = history();
        patch(Repo, "findAudioById", async () => null);
        expect(await errorOf(Library.recordListen(actor, input))).toMatchObject({ code: "NOT_FOUND" });
        expect(create).not.toHaveBeenCalled();
    });

    it("never puts the position after the end, and knows no share without a length", async () => {
        history();
        expect(await Library.recordListen(actor, { ...input, lastPosition: 90 })).toMatchObject({ lastPosition: 60, completionRate: 100 });
        history({ length: null });
        expect(await Library.recordListen(actor, { ...input, lastPosition: 90 })).toMatchObject({ lastPosition: 90, completionRate: 0 });
    });

    it("searches and continues only the caller's own listens", async () => {
        const { prisma } = await import("@/server/config/config.db");
        const wheres: unknown[] = [];
        const record = (async (args: { where: unknown }) => void wheres.push(args.where)) as never;
        patch(prisma.listeningHistory, "findFirst", record);
        patch(prisma.listeningHistory, "updateMany", record);
        await Repo.findListen("u", "s1", LISTEN);
        await Repo.continueListen("u", "s1", LISTEN, {
            status: "PAUSED", endedAt: new Date(0), lastPosition: 30, duration: 20, completionRate: 50,
        });
        expect(wheres).toEqual([
            { id: LISTEN, userId: "u", songId: "s1" },
            { id: LISTEN, userId: "u", songId: "s1", duration: { lte: 20 } },
        ]);
    });
});
