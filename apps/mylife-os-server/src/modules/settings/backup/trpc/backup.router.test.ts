// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getSettingsMessage }, { BackupServices: Backup }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/settings/locale.settings"),
    import("../backup.services"),
]);

describeProcedures(
    "settings backup router",
    [
        {
            path: "settings.backup.summary", service: Backup, method: "summary",
            result: { profile: 1, dailyLife: 2, personalGrowth: 3, finance: 4, music: 5 },
        },
        {
            path: "settings.backup.export", service: Backup, method: "export", message: "backupExported",
            input: { sections: ["profile", "finance"] }, invalid: { sections: [] },
        },
    ],
    // The settings actor also carries the request metadata stored with audit entries.
    { get: getSettingsMessage as never, logTag: "[settings]", actor: { ipAddress: null, userAgent: "test" } }
);
