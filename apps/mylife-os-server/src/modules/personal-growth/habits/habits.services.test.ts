import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ HabitsServices: Habits }, { HabitsRepository: Repo }, { PreferencesRepository }, { TrashServices }, { getPersonalGrowthMessage }] =
    await Promise.all([
        import("./habits.services"),
        import("./habits.repository"),
        import("@/server/modules/settings/preferences/preferences.repository"),
        import("@/server/modules/settings/trash/trash.services"),
        import("@/server/locales/personal-growth/locale.personal-growth"),
    ]);

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const actor = { userId: USER, locale: "en" as const };
const TODAY = "2026-12-30"; // a Wednesday
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

const { patch, restore } = createPatcher();
afterEach(restore);

const habit = (extra: Record<string, unknown> = {}) => ({
    id: "h1", name: "Read", description: null, icon: "repeat", frequency: "WEEKLY", targetCount: 2, isActive: true,
    startDate: day("2026-01-01"), endDate: null, ...extra,
});

/** One habit ticked on `done`; `weekStarts` is what each user saved. Returns the overview on TODAY. */
const overviewWith = async (done: string[], weekStarts: Record<string, number> = {}, extra: Record<string, unknown> = {}) => {
    const find = mock(async () => [{ ...habit(extra), logs: done.map((date) => ({ date: day(date) })) }]);
    patch(Repo, "findWithLogsSince", find);
    patch(PreferencesRepository, "findByUserId", async (userId: string) =>
        userId in weekStarts ? { weekStartsOn: weekStarts[userId] } : null
    );
    const overview = await Habits.overview(actor, { today: TODAY });
    expect(find).toHaveBeenCalledWith(USER, expect.any(Date));
    return overview;
};

describe("habits: the user's week", () => {
    // Saturday 26 and Sunday 27 December, for a habit of twice a week.
    const WEEKEND = ["2026-12-26", "2026-12-27"];
    const weekOf = async (weekStarts?: Record<string, number>) => {
        const { habits, heatmap } = await overviewWith(WEEKEND, weekStarts);
        return { thisWeek: habits[0]?.thisWeekCount, streak: habits[0]?.streak, heatmapFrom: heatmap[0]?.date, days: heatmap.length };
    };

    it("starts on Monday: both days are in the week before, which met the target", async () => {
        expect(await weekOf({ [USER]: 1 })).toEqual({ thisWeek: 0, streak: 1, heatmapFrom: "2026-10-12", days: 84 });
    });

    it("starts on Sunday: the days fall in two weeks and neither meets the target", async () => {
        expect(await weekOf({ [USER]: 0 })).toEqual({ thisWeek: 1, streak: 0, heatmapFrom: "2026-10-11", days: 84 });
    });

    it("starts on Saturday: both days are in this week", async () => {
        expect(await weekOf({ [USER]: 6 })).toEqual({ thisWeek: 2, streak: 1, heatmapFrom: "2026-10-10", days: 84 });
    });

    it("starts on Monday when nothing is saved, whatever another user chose", async () => {
        expect(await weekOf({ [OTHER]: 6 })).toEqual(await weekOf({ [USER]: 1 }));
    });

    it("starts today when today is the first day of the week", async () => {
        patch(Repo, "findWithLogsSince", async () => [{ ...habit(), logs: [{ date: day("2026-12-27") }] }]);
        patch(PreferencesRepository, "findByUserId", async () => ({ weekStartsOn: 0 }));
        const { habits, heatmap } = await Habits.overview(actor, { today: "2026-12-27" });
        expect(habits[0]?.thisWeekCount).toBe(1);
        expect(heatmap.at(-7)?.date).toBe("2026-12-27");
        expect(heatmap.slice(-6).every((d) => d.ratio === null)).toBe(true); // days still to come
    });

    it("counts weeks in a row and stops at the first one that missed the target", async () => {
        const { habits } = await overviewWith(["2026-12-28", "2026-12-29", "2026-12-21", "2026-12-22", "2026-12-14", "2026-12-07", "2026-12-08"]);
        expect(habits[0]).toMatchObject({ thisWeekCount: 2, streak: 2 }); // the week of the 14th has one day only
    });

    it("does not change daily streaks or the last 7 days", async () => {
        const done = ["2026-12-29", "2026-12-28", "2026-12-27"];
        for (const weekStartsOn of [1, 0, 6]) {
            const overview = await overviewWith(done, { [USER]: weekStartsOn }, { frequency: "DAILY", targetCount: 1 });
            expect(overview.habits[0]?.streak).toBe(3); // today can still be ticked
            expect(overview.weekDates).toEqual(["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30"]);
            expect(overview.habits[0]?.week).toEqual([false, false, false, true, true, true, false]);
        }
    });
});

describe("habits: changes", () => {
    const input = { habitId: "h1", date: "2026-12-29", done: true };
    /** Only USER owns "h1". */
    const owned = (extra: Record<string, unknown> = {}) =>
        patch(Repo, "findById", async (userId: string, id: string) => (userId === USER && id === "h1" ? habit(extra) : null));

    it("creates the habit for the caller; a daily one always counts once a day", async () => {
        const create = mock<(data: Record<string, unknown>) => Promise<{ id: string }>>(async () => ({ id: "h2" }));
        patch(Repo, "create", create);
        const values = { name: "Read", description: "  ", icon: "repeat" as const, targetCount: 3, startDate: "2026-12-01" };
        await Habits.create(actor, { ...values, frequency: "WEEKLY" });
        await Habits.create(actor, { ...values, frequency: "DAILY" });
        expect(create.mock.calls.map(([data]) => data)).toMatchObject([
            { userId: USER, description: null, targetCount: 3, startDate: day("2026-12-01") },
            { userId: USER, targetCount: 1 },
        ]);
    });

    it("ticks and unticks one day", async () => {
        owned();
        const [upsert, remove] = [mock(async () => ({})), mock(async () => ({}))];
        patch(Repo, "upsertLog", upsert);
        patch(Repo, "deleteLog", remove);
        expect(await Habits.toggleLog(actor, input)).toEqual(input);
        await Habits.toggleLog(actor, { ...input, done: false });
        expect(upsert.mock.calls).toEqual([["h1", day("2026-12-29")]] as never);
        expect(remove.mock.calls).toEqual([["h1", day("2026-12-29")]] as never);
    });

    it("refuses a paused habit, a day before the start and another user's habit, without saving", async () => {
        const upsert = mock(async () => ({}));
        patch(Repo, "upsertLog", upsert);
        const refused = async (who = actor) => {
            const error = await errorOf(Habits.toggleLog(who, input));
            return [error?.code, error?.message];
        };
        owned({ isActive: false });
        expect(await refused()).toEqual(["BAD_REQUEST", getPersonalGrowthMessage("en", "habitPausedLocked")]);
        owned({ startDate: day("2026-12-30") });
        expect(await refused()).toEqual(["BAD_REQUEST", getPersonalGrowthMessage("en", "habitDateBeforeStart")]);
        owned();
        expect(await refused({ ...actor, userId: OTHER })).toEqual(["NOT_FOUND", getPersonalGrowthMessage("en", "habitNotFound")]);
        expect(upsert).not.toHaveBeenCalled();
    });

    it("pauses and deletes only the caller's habit", async () => {
        const setActive = mock(async (userId: string) => ({ count: userId === USER ? 1 : 0 }));
        const trash = mock(async (userId: string) => (userId === USER ? "trash-1" : null));
        patch(Repo, "setActive", setActive);
        patch(TrashServices, "trash", trash);
        const other = { ...actor, userId: OTHER };

        expect(await Habits.setActive(actor, { id: "h1", isActive: false })).toEqual({ id: "h1", isActive: false });
        expect(await Habits.remove(actor, "h1")).toEqual({ id: "h1", trashItemId: "trash-1" });
        expect(trash).toHaveBeenCalledWith(USER, "habit", "h1");
        expect((await errorOf(Habits.setActive(other, { id: "h1", isActive: false })))?.code).toBe("NOT_FOUND");
        expect((await errorOf(Habits.remove(other, "h1")))?.code).toBe("NOT_FOUND");
    });
});
