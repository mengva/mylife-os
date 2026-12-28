// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getDailyLifeMessage }, { JournalServices: Journal }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/daily-life/locale.dailyLife"),
    import("../journal.services"),
]);

const DAY = "2026-12-20";
const P = "dailyLife.journal";

describeProcedures(
    "daily-life journal router",
    [
        { path: `${P}.list`, service: Journal, method: "list" },
        { path: `${P}.getByDate`, service: Journal, method: "getByDate", input: { date: DAY }, invalid: { date: "20/12/2026" }, args: (input) => [input.date] },
        {
            path: `${P}.save`, service: Journal, method: "save", message: "journalSaved",
            input: { date: DAY, content: "Walked by the Mekong.", mood: "VERY_HAPPY" }, invalid: { date: DAY, content: " " },
        },
        {
            path: `${P}.save`, service: Journal, method: "save", message: "journalSaved",
            input: { date: DAY, content: "Walked by the Mekong.", moods: ["VERY_HAPPY", "SLEEPING"] },
            invalid: { date: DAY, content: "Text", moods: ["CRYING", "CRYING"] },
        },
        { path: `${P}.getMood`, service: Journal, method: "getMood", input: { date: DAY }, invalid: { date: "2026-02-30" }, args: (input) => [input.date] },
        {
            path: `${P}.saveMood`, service: Journal, method: "saveMood", message: "moodSaved",
            input: { date: DAY, mood: "RELIEVED" }, invalid: { date: DAY, mood: "HAPPY" }, // not a MoodType
        },
        {
            path: `${P}.remove`, service: Journal, method: "remove", message: "journalDeleted",
            input: { date: DAY }, invalid: {}, args: (input) => [input.date],
        },
    ],
    { get: getDailyLifeMessage as never, logTag: "[daily-life]" }
);

// The rules of the mood question's schema, and the mood list both apps share.
const { describe, expect, it } = await import("bun:test");
const { getActivitiesValidation, getDailyLifeJournalValidation, getJournalValidation, JOURNAL_MOODS_MAX } = await import("@workspace/shared/schema/daily-life");
const { getJournalValidationLabel, getValidationLabel } = await import("@workspace/shared/locale/daily-life");
const { LOCALES } = await import("@workspace/shared/locale/common");
const { MOOD_TYPES } = await import("@workspace/shared/emoji/mood.constants");
const { MoodType } = await import("@/server/generated/client");

describe("zodValidationSaveMood", () => {
    const en = getDailyLifeJournalValidation("en").zodValidationSaveMood;
    const lo = getDailyLifeJournalValidation("lo").zodValidationSaveMood;
    const firstMessage = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
        result.success ? null : result.error?.issues[0]?.message;

    it("needs a mood: none is filled in when it is left out or null", () => {
        expect(firstMessage(en.safeParse({ date: DAY }))).toBe("Mood must be a valid mood");
        expect(firstMessage(en.safeParse({ date: DAY, mood: null }))).toBe("Mood must be a valid mood");
    });

    it("refuses a day in the future and a missing day", () => {
        expect(firstMessage(en.safeParse({ date: "2999-01-01", mood: "CRYING" }))).toBe("Date cannot be in the future");
        expect(en.safeParse({ mood: "CRYING" }).success).toBe(false);
    });

    it("gives the messages in Lao", () => {
        expect(firstMessage(lo.safeParse({ date: DAY, mood: "HAPPY" }))).toBe("ກະລຸນາເລືອກ ອາລົມ ທີ່ຖືກຕ້ອງ");
        expect(firstMessage(lo.safeParse({ date: "2999-01-01", mood: "CRYING" }))).toBe("ວັນທີຕ້ອງບໍ່ແມ່ນວັນທີໃນອະນາຄົດ");
    });
});

describe("the moods of a day", () => {
    const FIVE = MOOD_TYPES.slice(0, JOURNAL_MOODS_MAX);
    const SIX = MOOD_TYPES.slice(0, JOURNAL_MOODS_MAX + 1);
    const messageOf = (locale: (typeof LOCALES)[number], moods: unknown) =>
        getJournalValidation(locale).zodValidationJournalMoods.safeParse(moods).error?.issues[0]?.message ?? null;

    it("can be none and at most five, each only once", () => {
        expect(JOURNAL_MOODS_MAX).toBe(5);
        expect(messageOf("en", [])).toBeNull();
        expect(messageOf("en", FIVE)).toBeNull();
        expect(messageOf("en", SIX)).toBe("Pick at most 5 moods for one day");
        expect(messageOf("en", ["CRYING", "SLEEPING", "CRYING"])).toBe("The same mood was picked twice");
        expect(messageOf("en", ["HAPPY"])).toBe("Mood must be a valid mood");
    });

    it("gives the messages in Lao", () => {
        expect(messageOf("lo", SIX)).toBe("ເລືອກອາລົມໄດ້ບໍ່ເກີນ 5 ອັນຕໍ່ມື້");
        expect(messageOf("lo", ["CRYING", "CRYING"])).toBe("ເລືອກອາລົມດຽວກັນຊ້ຳ");
    });

    it("are part of the form, and a save may leave them out", () => {
        const { zodValidationJournalForm: form, zodValidationSaveJournal: save } = getDailyLifeJournalValidation("en");
        expect(form.safeParse({ content: "Text", moods: SIX }).success).toBe(false);
        expect(form.parse({ content: "Text", moods: FIVE }).moods).toEqual(FIVE);
        expect(save.safeParse({ date: DAY, content: "Text", moods: SIX }).success).toBe(false);
        expect(save.parse({ date: DAY, content: "Text", mood: "CRYING" })).toEqual({ date: DAY, content: "Text", mood: "CRYING" });
    });
});

describe("a text with HTML", () => {
    const messageOf = (schema: { safeParse: (value: string) => { error?: { issues: { message: string }[] } } }) =>
        schema.safeParse("<b>x</b>").error?.issues[0]?.message;

    for (const locale of LOCALES) {
        it(`is refused with the name of the field in the user's language (${locale})`, () => {
            const journal = getJournalValidation(locale);
            const activity = getActivitiesValidation(locale);
            expect(messageOf(journal.zodValidationJournalEntry)).toContain(getJournalValidationLabel(locale, "journalEntry"));
            expect(messageOf(journal.zodValidationJournalTag)).toContain(getJournalValidationLabel(locale, "tag"));
            expect(messageOf(activity.zodValidationActivityName)).toContain(getValidationLabel(locale, "activityName"));
            expect(messageOf(activity.zodValidationActivityDescription)).toContain(getValidationLabel(locale, "activityDescription"));
            expect(messageOf(activity.zodValidationActivityCategory)).toContain(getValidationLabel(locale, "activityCategory"));
            expect(messageOf(activity.zodValidationTag)).toContain(getValidationLabel(locale, "tag"));
        });
    }
});

describe("MOOD_TYPES", () => {
    it("has exactly the moods of the database", () => {
        expect([...MOOD_TYPES].sort()).toEqual((Object.values(MoodType) as (typeof MOOD_TYPES)[number][]).sort());
    });
});
