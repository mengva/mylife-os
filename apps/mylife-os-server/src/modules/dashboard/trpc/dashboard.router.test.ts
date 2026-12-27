// Env is set by the bunfig preload; describeProcedures loads the whole app router.
export {};

await import("@/server/config/config.env");

const [{ describeProcedures }, { getDashboardMessage }, { DashboardServices: Services }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/dashboard/locale.dashboard"),
    import("../dashboard.services"),
]);

describeProcedures(
    "dashboard router",
    [
        {
            path: "dashboard.summary", service: Services, method: "summary",
            input: { startDate: "2026-12-01", endDate: "2026-12-31", timezoneOffset: -420, currencyCode: "THB" },
            invalid: { startDate: "2026-12-01", endDate: "2026-12-31", currencyCode: "baht" },
        },
    ],
    { get: getDashboardMessage as never, logTag: "[dashboard]" }
);
