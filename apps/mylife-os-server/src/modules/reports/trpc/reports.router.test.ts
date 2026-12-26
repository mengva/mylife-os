// Env is set by the bunfig preload; describeProcedures loads the whole app router.
export {};

await import("@/server/config/config.env");

const [{ describeProcedures }, { getReportsMessage }, { ReportsServices: Services }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/reports/locale.reports"),
    import("../reports.services"),
]);

describeProcedures(
    "reports router",
    [
        {
            path: "reports.summary", service: Services, method: "summary",
            input: { period: "six-months", currencyCode: "USD" }, invalid: { period: "month", currencyCode: "$" },
        },
        {
            path: "reports.summary", service: Services, method: "summary",
            input: { period: "month", timezoneOffset: -420 }, invalid: { period: "month", timezoneOffset: 5000 },
        },
    ],
    { get: getReportsMessage as never, logTag: "[reports]" }
);
