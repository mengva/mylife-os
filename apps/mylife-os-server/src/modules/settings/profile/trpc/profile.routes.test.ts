// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getSettingsMessage }, { ProfileServices: Profile }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/settings/locale.settings"),
    import("../profile.services"),
]);

describeProcedures(
    "settings profile router (avatar)",
    [
        // The message depends on the input: a new photo or a removed one.
        {
            path: "settings.profile.setAvatar", service: Profile, method: "setAvatar", message: "avatarUpdated",
            input: { assetId: "66666666-6666-4666-8666-666666666666" }, invalid: { assetId: "x" },
        },
        {
            path: "settings.profile.setAvatar", service: Profile, method: "setAvatar", message: "avatarRemoved",
            input: { assetId: null }, invalid: {},
        },
    ],
    // The settings actor also carries the request metadata stored with audit entries.
    { get: getSettingsMessage as never, logTag: "[settings]", actor: { ipAddress: null, userAgent: "test" } }
);
