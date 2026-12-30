// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getSettingsMessage }, { ActivityHistoryServices: History }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/settings/locale.settings"),
    import("../activity-history.services"),
]);

const ID = "33333333-3333-4333-8333-333333333333";
const FROM = "2026-12-01T00:00:00.000Z";
const TO = "2026-12-31T00:00:00.000Z";
const P = "settings.activityHistory";

describeProcedures(
    "settings activity history router",
    [
        { path: `${P}.list`, service: History, method: "list", input: { page: 2, limit: 10, action: "UPDATE", from: FROM, to: TO }, invalid: { page: 1, limit: 10, from: TO, to: FROM } },
        { path: `${P}.list`, service: History, method: "list", input: { page: 1, limit: 10 }, invalid: { page: 1, limit: 10, action: "READ" } },
        { path: `${P}.list`, service: History, method: "list", input: { page: 1, limit: 10 }, invalid: { page: 1, limit: 100_000 } },
        { path: `${P}.get`, service: History, method: "get", input: { id: ID }, invalid: { id: "x" }, args: (input) => [input.id] },
        { path: `${P}.entities`, service: History, method: "entities" },
    ],
    { get: getSettingsMessage as never, logTag: "[settings]", actor: { ipAddress: null, userAgent: "test" } }
);
