import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ ActivitiesServices: Activities }, { TrashServices }, { prisma }, { getDailyLifeMessage }] = await Promise.all([
    import("./activities.services"),
    import("@/server/modules/settings/trash/trash.services"),
    import("@/server/config/config.db"),
    import("@/server/locales/daily-life/locale.dailyLife"),
]);

// The queries of the repository are the real ones, on two tables in memory.

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const actor = { userId: USER, locale: "en" as const };
const stranger = { userId: OTHER, locale: "lo" as const };
const START = "2026-12-20T08:00:00.000Z";
const END = "2026-12-20T09:30:00.000Z";

type Row = Record<string, unknown> & { id: string; userId: string };
let activities: Row[];
let categories: Row[];

const { patch, restore } = createPatcher();

const isMine = (where: { id?: string; userId: string }) => (row: Row) => row.userId === where.userId && (!where.id || row.id === where.id);
const input = (changes: object = {}) => ({ title: "Run", startAt: START, isAllDay: false, ...changes });

beforeEach(() => {
    const at = new Date("2026-12-01T00:00:00.000Z");
    activities = [];
    categories = [
        { id: "sport", userId: USER, name: "Sport", icon: null, color: "#112233", sortOrder: 0, isActive: true },
        { id: "theirs", userId: OTHER, name: "Work", icon: null, color: "#112233", sortOrder: 0, isActive: true },
    ];
    patch(prisma, "$transaction", async (run: (db: unknown) => unknown) => run(prisma));
    patch(prisma.activity, "create", async ({ data }: { data: Omit<Row, "id"> }) => {
        const row = { isCompleted: false, createdAt: at, updatedAt: at, ...data, id: `a${activities.length + 1}` } as unknown as Row;
        activities.push(row);
        return row;
    });
    patch(prisma.activity, "updateMany", async ({ where, data }: { where: { id: string; userId: string }; data: object }) => {
        const found = activities.filter(isMine(where));
        found.forEach((row) => Object.assign(row, data));
        return { count: found.length };
    });
    patch(prisma.activity, "findUnique", async ({ where }: { where: { id: string } }) => activities.find((row) => row.id === where.id) ?? null);
    patch(prisma.activityCategory, "findFirst", async ({ where }: { where: { id: string; userId: string } }) => categories.find(isMine(where)) ?? null);
    patch(prisma.activityCategory, "count", async ({ where }: { where: { userId: string } }) => categories.filter(isMine(where)).length);
    patch(prisma.activityCategory, "create", async ({ data }: { data: Row }) => {
        if (categories.some((row) => row.userId === data.userId && row.name === data.name)) throw Object.assign(new Error("unique"), { code: "P2002" });
        const row = { icon: null, isActive: true, ...data, id: `c${categories.length + 1}` };
        categories.push(row);
        return row;
    });
});

afterEach(restore);

describe("saving an activity", () => {
    it("belongs to the user of the session, is open, and answers with ISO times", async () => {
        const saved = await Activities.create(actor, input({ endAt: END, categoryId: "sport" }));
        expect(activities).toMatchObject([{ userId: USER, categoryId: "sport" }]);
        expect(saved).toEqual({
            id: "a1", categoryId: "sport", title: "Run", description: null, location: null, startAt: START, endAt: END,
            isAllDay: false, isCompleted: false, createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z",
        });
    });

    it("keeps no end for an all-day activity, and no empty texts", async () => {
        expect(await Activities.create(actor, input({ isAllDay: true, endAt: END, description: " ", location: "" }))).toMatchObject({
            isAllDay: true, endAt: null, description: null, location: null,
        });
    });

    it("refuses the category of someone else, and saves nothing", async () => {
        await Activities.create(actor, input());
        const refusal = { code: "NOT_FOUND", message: getDailyLifeMessage("en", "categoryNotFound") };
        expect(await errorOf(Activities.create(actor, input({ categoryId: "theirs" })))).toMatchObject(refusal);
        expect(await errorOf(Activities.update(actor, { id: "a1", ...input({ title: "Swim", categoryId: "theirs" }) }))).toMatchObject(refusal);
        expect(activities).toHaveLength(1);
        expect(activities[0]).toMatchObject({ title: "Run", categoryId: null });
    });

    it("changes every field, and a change does not reopen it", async () => {
        await Activities.create(actor, input({ endAt: END, categoryId: "sport", location: "Park" }));
        await Activities.toggle(actor, { id: "a1", isCompleted: true });
        expect(await Activities.update(actor, { id: "a1", ...input({ title: "Swim" }) })).toMatchObject({
            title: "Swim", categoryId: null, location: null, endAt: null, isCompleted: true,
        });
    });

    it("can be done and opened again", async () => {
        await Activities.create(actor, input());
        expect(await Activities.toggle(actor, { id: "a1", isCompleted: true })).toMatchObject({ isCompleted: true });
        expect(await Activities.toggle(actor, { id: "a1", isCompleted: false })).toMatchObject({ isCompleted: false });
    });
});

describe("an activity of someone else", () => {
    it("cannot be changed, done or removed, and is answered like a missing one", async () => {
        await Activities.create(actor, input());
        const trash = mock(async () => null);
        patch(TrashServices, "trash", trash);
        const refusal = { code: "NOT_FOUND", message: getDailyLifeMessage("lo", "activityNotFound") };
        for (const id of ["a1", "missing"]) {
            expect(await errorOf(Activities.update(stranger, { id, ...input({ title: "Mine now" }) }))).toMatchObject(refusal);
            expect(await errorOf(Activities.toggle(stranger, { id, isCompleted: true }))).toMatchObject(refusal);
            expect(await errorOf(Activities.remove(stranger, id))).toMatchObject(refusal);
        }
        expect(trash.mock.calls[0]).toEqual([OTHER, "activity", "a1"] as never);
        expect(activities).toMatchObject([{ userId: USER, title: "Run", isCompleted: false }]);
    });
});

it("a removed activity goes to the trash, and the answer has what Undo needs", async () => {
    const trash = mock(async () => "trash-1");
    patch(TrashServices, "trash", trash);
    expect(await Activities.remove(actor, "a1")).toEqual({ id: "a1", trashItemId: "trash-1" });
    expect(trash.mock.calls).toEqual([[USER, "activity", "a1"]] as never);
});

it("the list asks for the user's own activities, from the start up to but not including the end", async () => {
    const findMany = mock<(query: object) => Promise<Row[]>>(async () => []);
    patch(prisma.activity, "findMany", findMany);
    expect(await Activities.list(actor, { from: START, to: END })).toEqual([]);
    expect(findMany.mock.calls[0]![0]).toMatchObject({
        where: { userId: USER, startAt: { gte: new Date(START), lt: new Date(END) } },
        orderBy: [{ startAt: "asc" }, { createdAt: "asc" }],
    });
});

describe("categories", () => {
    it("lists only the active ones of the user", async () => {
        const findMany = mock<(query: object) => Promise<Row[]>>(async () => [categories[0]!]);
        patch(prisma.activityCategory, "findMany", findMany);
        expect(await Activities.listCategories(actor)).toEqual([{ id: "sport", name: "Sport", icon: null, color: "#112233", sortOrder: 0, isActive: true }]);
        expect(findMany.mock.calls[0]![0]).toMatchObject({ where: { userId: USER, isActive: true } });
    });

    it("puts a new one at the end of the user's own list", async () => {
        expect(await Activities.createCategory(actor, { name: "Family", color: "#445566" as never })).toMatchObject({ name: "Family", sortOrder: 1 });
        expect(categories.at(-1)).toMatchObject({ userId: USER });
    });

    it("refuses a name that the user has, but not one that someone else has", async () => {
        const error = await errorOf(Activities.createCategory(actor, { name: "Sport", color: "#445566" as never }));
        expect(error).toMatchObject({ code: "CONFLICT", message: getDailyLifeMessage("en", "categoryExists") });
        expect(await Activities.createCategory(actor, { name: "Work", color: "#445566" as never })).toMatchObject({ name: "Work" });
    });

    it("does not call another database error a used name", async () => {
        patch(prisma.activityCategory, "create", async () => {
            throw new Error("database is down");
        });
        expect((await errorOf(Activities.createCategory(actor, { name: "New", color: "#445566" as never })))?.message).toBe("database is down");
    });
});
