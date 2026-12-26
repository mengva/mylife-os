// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getSettingsMessage }, { PreferencesServices: Preferences }, { DEFAULT_PREFERENCES }, { LOCALES }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/settings/locale.settings"),
    import("../preferences.services"),
    import("@workspace/shared/schema/settings"),
    import("@workspace/shared/locale/common"),
]);

describeProcedures(
    "settings preferences router",
    [
        { path: "settings.preferences.get", service: Preferences, method: "get" },
        // Every language can be saved.
        ...LOCALES.map((locale) => ({
            path: "settings.preferences.update", service: Preferences, method: "update", message: "preferencesUpdated",
            input: { ...DEFAULT_PREFERENCES, locale }, invalid: { ...DEFAULT_PREFERENCES, locale: "fr" },
        })),
    ],
    { get: getSettingsMessage as never, logTag: "[settings]", actor: { ipAddress: null, userAgent: "test" } }
);

// The same shared schema validates the web form, so its rules are checked here too.
const { describe, expect, it } = await import("bun:test");
const { getSettingsPreferencesValidation } = await import("@workspace/shared/schema/settings");

describe("shared preferences schema", () => {
    const messageOf = (locale: (typeof LOCALES)[number], change: Record<string, unknown>) =>
        getSettingsPreferencesValidation(locale).zodValidationUpdatePreferences.safeParse({ ...DEFAULT_PREFERENCES, ...change }).error?.issues[0]?.message;

    it("accepts Lao, English, Thai and Chinese, and no other language", () => {
        for (const locale of ["lo", "en", "th", "zh"]) expect(messageOf("en", { locale })).toBeUndefined();
        for (const locale of ["fr", "zh-CN", "TH", "", null]) expect(messageOf("en", { locale })).toBeString();
    });

    it("explains a refused language in the user's language", () => {
        expect(messageOf("lo", { locale: "fr" })).toMatch(/\p{Script=Lao}/u);
        expect(messageOf("th", { locale: "fr" })).toMatch(/\p{Script=Thai}/u);
        expect(messageOf("zh", { locale: "fr" })).toMatch(/\p{Script=Han}/u);
    });
});
