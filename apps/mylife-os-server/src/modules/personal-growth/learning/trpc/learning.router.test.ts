// Env is set by the bunfig preload; describeProcedures loads the whole app router.
export {};

await import("@/server/config/config.env");

const [{ describeProcedures }, { getPersonalGrowthMessage }, { LearningServices: Learning }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/personal-growth/locale.personal-growth"),
    import("../learning.services"),
]);

const RECORD = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const values = {
    title: "Prisma", topic: "Code", durationMinutes: 45, learnedAt: "2026-12-01",
    resourceUrl: "https://example.com/docs", description: "Relations",
};

describeProcedures(
    "learning router",
    [
        {
            path: "personalGrowth.learning.list", service: Learning, method: "list",
            input: { topic: "Code", search: "prisma" }, invalid: { topic: 5 },
        },
        {
            path: "personalGrowth.learning.overview", service: Learning, method: "overview",
            input: { today: "2026-12-26" }, invalid: { today: "26/12/2026" },
        },
        {
            path: "personalGrowth.learning.create", service: Learning, method: "create", message: "learningCreated",
            input: values, invalid: { ...values, durationMinutes: 0 },
        },
        {
            path: "personalGrowth.learning.update", service: Learning, method: "update", message: "learningUpdated",
            input: { id: RECORD, ...values }, invalid: values, // no id
        },
        // remove hands the service only the id
        {
            path: "personalGrowth.learning.remove", service: Learning, method: "remove", message: "learningDeleted",
            input: { id: RECORD }, invalid: {}, args: (input) => [input.id],
        },
    ],
    { get: getPersonalGrowthMessage as never, logTag: "[personal-growth]" }
);
