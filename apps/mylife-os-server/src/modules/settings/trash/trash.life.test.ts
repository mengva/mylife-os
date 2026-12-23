import { describe, expect, it } from "bun:test";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

await import("@/server/config/config.env");

const { activityHandler, goalHandler, habitHandler, learningHandler } = await import("./trash.handlers.life");
const { fakeDb } = await import("./trash.test.utils");

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "en" as const, ipAddress: null, userAgent: null };
const at = new Date("2026-12-01T00:00:00.000Z");

const activity = {
    id: "a1", userId: USER, categoryId: "cat1", title: "Run", description: null, location: "Mekong",
    startAt: new Date("2026-12-24T06:00:00.000Z"), endAt: null, isAllDay: false, color: null, isCompleted: false,
    createdAt: at, updatedAt: at,
};
const goal = {
    id: "g1", userId: USER, title: "Read", description: null, status: "IN_PROGRESS", startDate: null,
    targetDate: new Date("2026-12-31T00:00:00.000Z"), completedAt: null, progress: 40, createdAt: at, updatedAt: at,
};
const habit = {
    id: "h1", userId: USER, name: "Water", description: null, icon: "droplet", frequency: "DAILY", targetCount: 1,
    isActive: true, startDate: at, endDate: null, createdAt: at, updatedAt: at,
};
const habitLog = (id: string, date: string) => ({ id, habitId: "h1", date: new Date(date), completed: true, count: 1, note: null, createdAt: at });

describe("trash: activity", () => {
    it("keeps the category name in the summary and deletes only the activity", async () => {
        const fake = fakeDb({ "activity.findFirst": () => ({ ...activity, category: { name: "Sport" } }) });
        const captured = await activityHandler.capture(fake.db, USER, "a1");

        expect(fake.args("activity.findFirst")[0]).toMatchObject({ where: { id: "a1", userId: USER } });
        expect(captured?.summary).toEqual({
            title: "Run", startAt: "2026-12-24T06:00:00.000Z", isAllDay: false, location: "Mekong", categoryName: "Sport",
        });
        expect(captured?.snapshot.activity).not.toHaveProperty("category");
        expect(fake.writes()).toEqual(["activity.delete"]);
    });

    it("comes back without a category deleted meanwhile", async () => {
        const fake = fakeDb();
        await activityHandler.restore(fake.db, actor, { activity } as never);
        expect(fake.args("activity.create")[0]).toMatchObject({ data: { id: "a1", categoryId: null } });
    });

    it("keeps a category that still exists", async () => {
        const fake = fakeDb({ "activityCategory.findFirst": () => ({ id: "cat1" }) });
        await activityHandler.restore(fake.db, actor, { activity } as never);
        expect(fake.args("activityCategory.findFirst")[0]).toMatchObject({ where: { id: "cat1", userId: USER } });
        expect(fake.args("activity.create")[0]).toMatchObject({ data: { categoryId: "cat1" } });
    });

    it("finds nothing to delete for another user's id", async () => {
        const fake = fakeDb();
        expect(await activityHandler.capture(fake.db, USER, "not-mine")).toBeNull();
        expect(fake.writes()).toEqual([]);
    });
});

describe("trash: goal and habit keep their history", () => {
    it("restores the goal, then its progress history", async () => {
        const logs = [{ id: "l1", goalId: "g1", previousProgress: 0, progress: 40, status: null, note: null, createdAt: at }];
        const fake = fakeDb({ "goal.findFirst": () => ({ ...goal, progressLogs: logs }) });
        const captured = await goalHandler.capture(fake.db, USER, "g1");
        expect(captured?.summary).toEqual({ title: "Read", status: "IN_PROGRESS", progress: 40, targetDate: "2026-12-31" });

        const restore = fakeDb();
        await goalHandler.restore(restore.db, actor, captured!.snapshot);
        expect(restore.writes()).toEqual(["goal.create", "goalProgressLog.createMany"]);
        expect(restore.args("goalProgressLog.createMany")[0]).toEqual({ data: logs });
    });

    it("restores the habit, then its ticked days", async () => {
        const logs = [habitLog("d1", "2026-12-20"), habitLog("d2", "2026-12-21")];
        const fake = fakeDb({ "habit.findFirst": () => ({ ...habit, logs }) });
        const captured = await habitHandler.capture(fake.db, USER, "h1");
        expect(captured?.summary).toEqual({ name: "Water", icon: "droplet", frequency: "DAILY", logCount: 2 });

        const restore = fakeDb();
        await habitHandler.restore(restore.db, actor, captured!.snapshot);
        expect(restore.writes()).toEqual(["habit.create", "habitLog.createMany"]);
    });

    it("skips the history insert when there is none", async () => {
        const fake = fakeDb();
        await habitHandler.restore(fake.db, actor, { habit, logs: [] } as never);
        expect(fake.writes()).toEqual(["habit.create"]);
    });
});

describe("trash: learning record", () => {
    it("round-trips the record", async () => {
        const record = {
            id: "r1", userId: USER, title: "Prisma", topic: "DB", description: null, resourceUrl: null,
            learnedAt: at, durationMinutes: 45, createdAt: at, updatedAt: at,
        };
        const fake = fakeDb({ "learningRecord.findFirst": () => record });
        const captured = await learningHandler.capture(fake.db, USER, "r1");
        expect(captured?.summary).toEqual({ title: "Prisma", topic: "DB", learnedAt: at.toISOString(), durationMinutes: 45 });

        const restore = fakeDb();
        await learningHandler.restore(restore.db, actor, captured!.snapshot);
        expect(restore.args("learningRecord.create")[0]).toEqual({ data: record });
    });
});
