import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ MusicHistoryServices: History, rangeStart }, { MusicHistoryRepository: Repo }, { prisma }] = await Promise.all([
    import("./history.services"),
    import("./history.repository"),
    import("@/server/config/config.db"),
]);

const { patch, restore } = createPatcher();
afterEach(restore);

const actor = { userId: "u", locale: "en" as const };
const LAOS = -420;

describe("rangeStart", () => {
    it("starts today at midnight in the user's timezone", () => {
        // 18:00 UTC on the 23rd is already 01:00 on the 24th in Laos.
        expect(rangeStart("TODAY", LAOS, new Date("2026-12-23T18:00:00Z"))?.toISOString()).toBe("2026-12-23T17:00:00.000Z");
        expect(rangeStart("TODAY", LAOS, new Date("2026-12-23T16:00:00Z"))?.toISOString()).toBe("2026-12-22T17:00:00.000Z");
        // West of UTC (New York, +300).
        expect(rangeStart("TODAY", 300, new Date("2026-12-24T03:00:00Z"))?.toISOString()).toBe("2026-12-23T05:00:00.000Z");
    });

    it("counts today as one of the days, and has no limit for ALL", () => {
        const now = new Date("2026-12-24T05:00:00Z");
        expect(rangeStart("WEEK", 0, now)?.toISOString()).toBe("2026-12-18T00:00:00.000Z");
        expect(rangeStart("MONTH", 0, now)?.toISOString()).toBe("2026-11-25T00:00:00.000Z");
        expect(rangeStart("ALL", 0, now)).toBeNull();
    });
});

describe("listening history", () => {
    it("returns the listens with a cover only for songs that have one", async () => {
        const row = {
            id: "h1", status: "SKIPPED", startedAt: new Date(0), duration: 42, completionRate: 33.4, source: "LIBRARY",
            song: { id: "s1", title: "Song", coverAsset: { storageKey: "app/covers/c1" } },
        };
        const find = mock(async () => [[row, { ...row, id: "h2", song: { ...row.song, coverAsset: null } }], 22]);
        patch(Repo, "findEntries", find);

        const result = await History.list(actor, { range: "ALL", timezoneOffset: 0, page: 2, limit: 20 });

        expect(find.mock.calls[0] as unknown).toEqual(["u", { from: null, status: undefined, search: undefined }, 20, 20]);
        expect(result.total).toBe(22);
        expect(result.items[0]).toMatchObject({ id: "h1", listenedSeconds: 42, completionRate: 33 });
        expect(result.items[0]!.song.coverUrl).toContain("app/covers/c1");
        expect(result.items[1]!.song.coverUrl).toBeNull();
    });

    it("sums up the listens and counts each song once", async () => {
        patch(Repo, "groupBySongAndStatus", async () => [
            { songId: "s1", status: "COMPLETED", _count: { _all: 2 }, _sum: { duration: 400 } },
            { songId: "s1", status: "SKIPPED", _count: { _all: 1 }, _sum: { duration: 20 } },
            { songId: "s2", status: "STOPPED", _count: { _all: 3 }, _sum: { duration: null } },
        ]);
        expect(await History.summary(actor, { range: "ALL", timezoneOffset: 0 })).toEqual({
            totalListens: 6, totalListenedSeconds: 420, distinctSongs: 2, completedPercent: 33,
        });
    });

    it("shows zeros when there are no listens", async () => {
        patch(Repo, "groupBySongAndStatus", async () => []);
        expect(await History.summary(actor, { range: "ALL", timezoneOffset: 0 })).toEqual({
            totalListens: 0, totalListenedSeconds: 0, distinctSongs: 0, completedPercent: 0,
        });
    });
});

describe("deleting listens", () => {
    it("deletes only among the caller's own listens", async () => {
        const deleteMany = mock(async () => ({ count: 1 }));
        patch(prisma.listeningHistory, "deleteMany", deleteMany);

        expect(await History.remove(actor, "h1")).toEqual({ id: "h1" });
        expect(await History.clear(actor)).toEqual({ count: 1 });

        expect(deleteMany.mock.calls as unknown).toEqual([
            [{ where: { id: "h1", userId: "u" } }],
            [{ where: { userId: "u" } }],
        ]);
    });

    it("answers not found when the listen is not the caller's", async () => {
        patch(Repo, "deleteEntry", async () => ({ count: 0 }));
        expect(await errorOf(History.remove(actor, "h1"))).toMatchObject({ code: "NOT_FOUND" });
    });
});
