import { afterEach, describe, expect, it, mock } from "bun:test";
import { LOCALES } from "@workspace/shared/locale/common";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ PreferencesServices: Preferences }, { PreferencesRepository: Repo }, { ActivityHistoryRepository: Audit }, { getSettingsMessage }, { DEFAULT_PREFERENCES }] = await Promise.all([
    import("./preferences.services"),
    import("./preferences.repository"),
    import("../activity-history/activity-history.repository"),
    import("@/server/locales/settings/locale.settings"),
    import("@workspace/shared/schema/settings"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const DB = { db: true };
const actorOf = (locale: (typeof LOCALES)[number] = "en", userId = USER) => ({ userId, locale, ipAddress: "127.0.0.1", userAgent: "test" });

const { patch, restore } = createPatcher();
afterEach(restore);

/** One saved row per user, in memory. */
const saved = (rows: Record<string, object> = {}) => {
    const dbs: unknown[] = [];
    patch(Repo, "transaction", async (handler: (db: unknown) => unknown) => handler(DB));
    patch(Repo, "findByUserId", async (userId: string, db?: unknown) => {
        dbs.push(db);
        return rows[userId] ?? null;
    });
    patch(Repo, "upsert", async (userId: string, data: object, db?: unknown) => {
        dbs.push(db);
        rows[userId] = { id: `setting-${userId}`, ...data, updatedAt: new Date("2026-12-26T00:00:00.000Z") };
        return rows[userId];
    });
    const audit = mock<(data: Record<string, unknown>, db?: unknown) => Promise<{ id: string }>>(async () => ({ id: "log" }));
    patch(Audit, "create", audit);
    return { rows, audit, dbs };
};

const row = (change: object = {}) => ({ id: "setting", ...DEFAULT_PREFERENCES, ...change, updatedAt: new Date("2026-12-01T00:00:00.000Z") });

describe("get", () => {
    it("gives the defaults to a user who saved nothing, without creating a row", async () => {
        const { rows } = saved();
        expect(await Preferences.get(actorOf())).toEqual({ ...DEFAULT_PREFERENCES, updatedAt: null });
        expect(rows).toEqual({});
    });

    it("gives a user only their own preferences", async () => {
        saved({ [OTHER]: row({ locale: "zh" }), [USER]: row({ locale: "th" }) });
        expect((await Preferences.get(actorOf())).locale).toBe("th");
    });
});

describe("update", () => {
    for (const locale of LOCALES) {
        it(`saves the language "${locale}" and gives it back`, async () => {
            saved({ [USER]: row({ locale: locale === "lo" ? "en" : "lo" }) });
            expect((await Preferences.update(actorOf(), { ...DEFAULT_PREFERENCES, locale })).locale).toBe(locale);
            expect((await Preferences.get(actorOf())).locale).toBe(locale);
        });
    }

    it("writes what changed in the history, in the user's language and the same transaction", async () => {
        const { audit, dbs } = saved({ [USER]: row({ locale: "lo" }) });
        await Preferences.update(actorOf("th"), { ...DEFAULT_PREFERENCES, locale: "zh" });
        const [entry, db] = audit.mock.calls[0]!;
        expect(entry).toMatchObject({
            userId: USER, action: "UPDATE", entity: "preferences", changedFields: ["locale"],
            description: getSettingsMessage("th", "auditPreferencesUpdated"),
        });
        expect([...dbs, db]).toEqual([DB, DB, DB]);
    });

    it("is a CREATE in the history the first time", async () => {
        const { audit } = saved();
        await Preferences.update(actorOf(), { ...DEFAULT_PREFERENCES, locale: "th" });
        expect(audit.mock.calls[0]![0].action).toBe("CREATE");
    });

    it("writes no history when nothing changed", async () => {
        const { audit } = saved({ [USER]: row() });
        await Preferences.update(actorOf(), DEFAULT_PREFERENCES);
        expect(audit).not.toHaveBeenCalled();
    });

    it("leaves another user's preferences alone", async () => {
        const { rows } = saved({ [OTHER]: row({ locale: "lo" }) });
        await Preferences.update(actorOf(), { ...DEFAULT_PREFERENCES, locale: "th" });
        expect(rows[OTHER]).toMatchObject({ locale: "lo" });
    });

    it("saves nothing when the history cannot be written", async () => {
        saved({ [USER]: row({ locale: "lo" }) });
        patch(Audit, "create", async () => { throw new Error("history is down"); });
        expect((await errorOf(Preferences.update(actorOf(), { ...DEFAULT_PREFERENCES, locale: "th" })))?.message).toBe("history is down");
    });
});

describe("weekStartsOn", () => {
    it("is the caller's saved day, or Monday without a valid one", async () => {
        saved({ [USER]: row({ weekStartsOn: 0 }), [OTHER]: row({ weekStartsOn: 6 }), old: row({ weekStartsOn: 3 }) });
        expect(await Preferences.weekStartsOn(USER)).toBe(0); // Sunday is 0, not "nothing saved"
        expect(await Preferences.weekStartsOn(OTHER)).toBe(6);
        expect(await Preferences.weekStartsOn("old")).toBe(1);
        expect(await Preferences.weekStartsOn("nobody")).toBe(1);
    });
});

describe("defaultCurrency", () => {
    it("is the saved currency, or kip without one", async () => {
        saved({ [USER]: row({ currencyCode: "THB" }), [OTHER]: row({ currencyCode: "XYZ" }) });
        expect(await Preferences.defaultCurrency(USER)).toBe("THB");
        expect(await Preferences.defaultCurrency(OTHER)).toBe("LAK");
        expect(await Preferences.defaultCurrency("nobody")).toBe("LAK");
    });
});
