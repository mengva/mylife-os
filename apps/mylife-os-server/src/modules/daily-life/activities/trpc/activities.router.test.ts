// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getDailyLifeMessage }, { ActivitiesServices: Activities }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/daily-life/locale.dailyLife"),
    import("../activities.services"),
]);

const ID = "33333333-3333-4333-8333-333333333333";
const START = "2026-12-20T08:00:00.000Z";
const EARLIER = "2026-12-20T07:00:00.000Z";
const NEXT_DAY = "2026-12-21T08:00:00.000Z";
const P = "dailyLife.activities";
const FIELDS = { title: "Run by the Mekong", startAt: START, isAllDay: false };

describeProcedures(
    "daily-life activities router",
    [
        { path: `${P}.list`, service: Activities, method: "list", input: { from: START, to: NEXT_DAY }, invalid: { from: START, to: EARLIER } },
        { path: `${P}.create`, service: Activities, method: "create", message: "activityCreated", input: FIELDS, invalid: { ...FIELDS, title: " " } },
        { path: `${P}.create`, service: Activities, method: "create", message: "activityCreated", input: { ...FIELDS, endAt: NEXT_DAY }, invalid: { ...FIELDS, endAt: EARLIER } },
        // An all-day activity has no end, so a wrong one does not matter.
        { path: `${P}.create`, service: Activities, method: "create", message: "activityCreated", input: { ...FIELDS, isAllDay: true, endAt: EARLIER } },
        { path: `${P}.update`, service: Activities, method: "update", message: "activityUpdated", input: { id: ID, ...FIELDS }, invalid: FIELDS },
        // The message depends on the input: done, or open again.
        { path: `${P}.toggle`, service: Activities, method: "toggle", message: "activityCompleted", input: { id: ID, isCompleted: true }, invalid: { id: ID } },
        { path: `${P}.toggle`, service: Activities, method: "toggle", message: "activityReopened", input: { id: ID, isCompleted: false }, invalid: { id: "x", isCompleted: false } },
        { path: `${P}.remove`, service: Activities, method: "remove", message: "activityDeleted", input: { id: ID }, invalid: { id: "x" }, args: (input) => [input.id] },
        { path: `${P}.categories.list`, service: Activities, method: "listCategories" },
        { path: `${P}.categories.create`, service: Activities, method: "createCategory", message: "categoryCreated", input: { name: "Sport" }, invalid: { name: "Sport", color: "not a color" } },
    ],
    { get: getDailyLifeMessage as never, logTag: "[daily-life]" }
);
