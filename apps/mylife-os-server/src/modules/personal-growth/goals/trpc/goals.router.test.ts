// Everything is imported after the env is set, so mark the file as a module for top-level await.
export {};

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [{ describeProcedures }, { getPersonalGrowthMessage }, { GoalsServices: Goals }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/personal-growth/locale.personal-growth"),
    import("../goals.services"),
]);

const GOAL = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

describeProcedures(
    "goals router",
    [
        { path: "personalGrowth.goals.list", service: Goals, method: "list", input: { status: "IN_PROGRESS" }, invalid: { status: "PAUSED" } },
        // get and remove hand the service only the id
        { path: "personalGrowth.goals.get", service: Goals, method: "get", input: { id: GOAL }, invalid: { id: "x" }, args: (input) => [input.id] },
        {
            path: "personalGrowth.goals.create", service: Goals, method: "create", message: "goalCreated",
            input: { title: "Run 10 km", status: "NOT_STARTED", progress: 0 },
            invalid: { title: "Run 10 km", startDate: "2026-06-01", targetDate: "2026-01-01" }, // target before start
        },
        {
            path: "personalGrowth.goals.update", service: Goals, method: "update", message: "goalUpdated",
            input: { id: GOAL, title: "Run 12 km", status: "IN_PROGRESS", progress: 40 }, invalid: { id: GOAL, title: "Run", progress: 101 },
        },
        {
            path: "personalGrowth.goals.updateProgress", service: Goals, method: "updateProgress", message: "goalProgressSaved",
            input: { id: GOAL, progress: 60 }, invalid: { id: GOAL, progress: -1 },
        },
        {
            path: "personalGrowth.goals.remove", service: Goals, method: "remove", message: "goalDeleted",
            input: { id: GOAL }, invalid: {}, args: (input) => [input.id],
        },
    ],
    { get: getPersonalGrowthMessage as never, logTag: "[personal-growth]" }
);
