// Env is set by the bunfig preload; describeProcedures loads the whole app router.
export {};

await import("@/server/config/config.env");

const [{ describeProcedures }, { getPersonalGrowthMessage }, { HabitsServices: Habits }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/personal-growth/locale.personal-growth"),
    import("../habits.services"),
]);

const HABIT = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

describeProcedures(
    "habits router",
    [
        {
            path: "personalGrowth.habits.overview", service: Habits, method: "overview",
            input: { today: "2026-12-26" }, invalid: { today: "26/12/2026" },
        },
        {
            path: "personalGrowth.habits.create", service: Habits, method: "create", message: "habitCreated",
            input: { name: "Read", icon: "repeat", frequency: "WEEKLY", targetCount: 3, startDate: "2026-12-01" },
            invalid: { name: "Read", frequency: "WEEKLY", targetCount: 8, startDate: "2026-12-01" }, // a week has 7 days
        },
        {
            path: "personalGrowth.habits.update", service: Habits, method: "update", message: "habitUpdated",
            input: { id: HABIT, name: "Read", icon: "repeat", frequency: "WEEKLY", targetCount: 3, startDate: "2026-12-01" },
            // Nothing has a default: a missing target is refused, not reset to 1.
            invalid: { id: HABIT, name: "Read", icon: "repeat", frequency: "WEEKLY", startDate: "2026-12-01" },
        },
        {
            path: "personalGrowth.habits.setActive", service: Habits, method: "setActive",
            message: (_result, input) => (input.isActive ? "habitResumed" : "habitPaused"),
            input: { id: HABIT, isActive: false }, invalid: { id: HABIT },
        },
        {
            path: "personalGrowth.habits.setActive", service: Habits, method: "setActive",
            message: (_result, input) => (input.isActive ? "habitResumed" : "habitPaused"),
            input: { id: HABIT, isActive: true }, invalid: { id: "x", isActive: true },
        },
        // remove hands the service only the id
        {
            path: "personalGrowth.habits.remove", service: Habits, method: "remove", message: "habitDeleted",
            input: { id: HABIT }, invalid: {}, args: (input) => [input.id],
        },
        {
            path: "personalGrowth.habits.toggleLog", service: Habits, method: "toggleLog", message: "habitLogSaved",
            input: { habitId: HABIT, date: "2026-12-01", done: true }, invalid: { habitId: HABIT, date: "2026-12-01" },
        },
    ],
    { get: getPersonalGrowthMessage as never, logTag: "[personal-growth]" }
);
