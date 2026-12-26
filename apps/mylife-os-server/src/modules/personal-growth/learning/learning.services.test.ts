import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ LearningServices: Learning }, { LearningRepository: Repo }, { TrashServices }, { getPersonalGrowthMessage }, { prisma }, { getLearningValidation, LEARNING_LIST_LIMIT }] =
    await Promise.all([
        import("./learning.services"),
        import("./learning.repository"),
        import("@/server/modules/settings/trash/trash.services"),
        import("@/server/locales/personal-growth/locale.personal-growth"),
        import("@/server/config/config.db"),
        import("@workspace/shared/schema/personal-growth"),
    ]);

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const actor = { userId: USER, locale: "en" as const };
const other = { ...actor, userId: OTHER };
const noon = (value: string) => new Date(`${value}T12:00:00.000Z`);

const { patch, restore } = createPatcher();
afterEach(restore);

const row = (extra: Record<string, unknown> = {}) => ({
    id: "l1", title: "Prisma", topic: "Code", description: null, resourceUrl: null, learnedAt: noon("2026-12-01"), durationMinutes: 45, ...extra,
});
const values = {
    title: "Prisma relations", topic: "Code", durationMinutes: 60, learnedAt: "2026-12-02",
    resourceUrl: "https://example.com/docs", description: "One to many",
};

describe("learning: update", () => {
    type Query = { where: Record<string, unknown>; data: Record<string, unknown> };
    /** The database call the update makes; only USER owns "l1". */
    const saves = () => {
        const updateMany = mock<(query: Query) => Promise<{ count: number }>>(async ({ where }) => ({
            count: where.userId === USER && where.id === "l1" ? 1 : 0,
        }));
        patch(prisma, "learningRecord", { updateMany });
        return updateMany;
    };

    it("saves every field of the caller's record", async () => {
        const updateMany = saves();
        expect(await Learning.update(actor, { id: "l1", ...values })).toEqual({ id: "l1" });
        expect(updateMany.mock.calls).toEqual([[{ where: { id: "l1", userId: USER }, data: { ...values, learnedAt: noon("2026-12-02") } }]]);
    });

    it("removes the topic, link and notes when they are emptied", async () => {
        const updateMany = saves();
        await Learning.update(actor, { id: "l1", ...values, topic: null, resourceUrl: "", description: "  " });
        expect(updateMany.mock.calls[0]?.[0].data).toMatchObject({ topic: null, resourceUrl: null, description: null });
    });

    it("answers not found for a missing record and for another user's record", async () => {
        saves();
        for (const update of [Learning.update(actor, { id: "l9", ...values }), Learning.update(other, { id: "l1", ...values })]) {
            const error = await errorOf(update);
            expect([error?.code, error?.message]).toEqual(["NOT_FOUND", getPersonalGrowthMessage("en", "learningNotFound")]);
        }
    });
});

describe("learning: update validation", () => {
    const input = { id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", ...values };
    const parse = (change: object, locale: "en" | "lo" = "en") =>
        getLearningValidation(locale).zodValidationUpdateLearning.safeParse({ ...input, ...change });

    it("accepts a whole record", () => {
        expect(parse({}).data).toEqual(input);
        expect(parse({ topic: null, resourceUrl: null, description: null }).success).toBe(true);
    });

    it("refuses an empty title, 0 minutes, over 24 hours, a future day, an unsafe link and a wrong id", () => {
        const wrong = [{ title: " " }, { durationMinutes: 0 }, { durationMinutes: 1441 }, { learnedAt: "2999-01-01" }, { resourceUrl: "javascript:alert(1)" }, { id: "x" }];
        for (const bad of wrong) expect([bad, parse(bad).success]).toEqual([bad, false]);
    });

    it("explains it in Lao", () => {
        const message = parse({ title: "" }, "lo").error?.issues[0]?.message ?? "";
        expect(message).toMatch(/[\u0E80-\u0EFF]/);
    });
});

describe("learning: list, overview, create and delete", () => {
    it("lists the caller's records; an unknown duration counts as 0", async () => {
        const find = mock(async () => ({ items: [row(), row({ id: "l2", durationMinutes: null })], total: 2 }));
        patch(Repo, "findMany", find);
        const { items, total } = await Learning.list(actor, { topic: "Code" });
        expect(find).toHaveBeenCalledWith(USER, { topic: "Code" }, LEARNING_LIST_LIMIT);
        expect(total).toBe(2);
        expect(items.map((item) => [item.id, item.learnedAt, item.durationMinutes])).toEqual([["l1", "2026-12-01", 45], ["l2", "2026-12-01", 0]]);
    });

    it("adds up 8 weeks that end today and sorts topics by time", async () => {
        const since = mock(async () => [
            { learnedAt: noon("2026-12-26"), durationMinutes: 30 },
            { learnedAt: noon("2026-12-20"), durationMinutes: 10 }, // first day of the last week
            { learnedAt: noon("2026-12-19"), durationMinutes: 5 }, // the week before
        ]);
        patch(Repo, "totals", async () => ({ _count: { _all: 3 }, _sum: { durationMinutes: 45 } }));
        patch(Repo, "sumByTopic", async () => [
            { topic: null, _count: { _all: 1 }, _sum: { durationMinutes: 5 } },
            { topic: "Code", _count: { _all: 2 }, _sum: { durationMinutes: 40 } },
        ]);
        patch(Repo, "findSince", since);

        const overview = await Learning.overview(actor, { today: "2026-12-26" });
        expect(since).toHaveBeenCalledWith(USER, new Date("2026-11-01T00:00:00.000Z"));
        expect(overview.stats).toEqual({ totalMinutes: 45, sessions: 3, topics: 2, averageMinutes: 15 });
        expect(overview.weekly).toHaveLength(8);
        expect(overview.weekly.slice(-2).map((week) => week.minutes)).toEqual([5, 40]);
        expect(overview.byTopic.map((topic) => topic.topic)).toEqual(["Code", null]);
    });

    it("answers zeros without records", async () => {
        patch(Repo, "totals", async () => ({ _count: { _all: 0 }, _sum: { durationMinutes: null } }));
        patch(Repo, "sumByTopic", async () => []);
        patch(Repo, "findSince", async () => []);
        const { stats, byTopic } = await Learning.overview(actor, { today: "2026-12-26" });
        expect(stats).toEqual({ totalMinutes: 0, sessions: 0, topics: 0, averageMinutes: 0 });
        expect(byTopic).toEqual([]);
    });

    it("creates the record for the caller", async () => {
        const create = mock(async (data: Record<string, unknown>) => row(data));
        patch(Repo, "create", create);
        expect(await Learning.create(actor, { ...values, topic: " " })).toEqual({ id: "l1", ...values, topic: null });
        expect(create).toHaveBeenCalledWith({ userId: USER, ...values, topic: null, learnedAt: noon("2026-12-02") });
    });

    it("moves only the caller's record to the trash", async () => {
        const trash = mock(async (userId: string) => (userId === USER ? "trash-1" : null));
        patch(TrashServices, "trash", trash);
        expect(await Learning.remove(actor, "l1")).toEqual({ id: "l1", trashItemId: "trash-1" });
        expect(trash).toHaveBeenCalledWith(USER, "learning", "l1");
        expect((await errorOf(Learning.remove(other, "l1")))?.code).toBe("NOT_FOUND");
    });
});
