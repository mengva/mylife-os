import { z } from "zod";
import {
    getJournalValidationLabel,
    getJournalValidationMessage,
    type JournalValidationLabelKey,
    type JournalValidationMessageKey,
} from "../../../locale/daily-life";
import type { Locale } from "../../../locale/common/common.locale.type";
import { DEFAULT_MOOD, MOOD_TYPES } from "../../../emoji/mood.constants";
import { buildPastOrTodayDateSchema, zodLimitedList, zodSanitizeInput } from "../../common/common.variables";
import {
    JOURNAL_CONTENT_MAX_LENGTH,
    JOURNAL_ENTRY_MAX_LENGTH,
    JOURNAL_MOODS_MAX,
    JOURNAL_SECTION_MAX_LENGTH,
    JOURNAL_TAG_MAX_LENGTH,
    JOURNAL_TITLE_MAX_LENGTH,
} from "./journal.constants";

// ==========================================
// Build journal field schemas for a locale
// ==========================================

const buildJournalValidation = (locale: Locale) => {
    const msg = (key: JournalValidationMessageKey, params?: Record<string, string | number>) =>
        getJournalValidationMessage(locale, key, params);
    const lbl = (key: JournalValidationLabelKey) => getJournalValidationLabel(locale, key);

    const zodValidationJournalEntry = zodSanitizeInput(lbl("journalEntry"), locale)(
        z.string()
            .trim()
            .min(1, msg("required", { label: lbl("journalEntry") }))
            .max(JOURNAL_ENTRY_MAX_LENGTH, msg("journalEntryTooLong", { label: lbl("journalEntry"), max: JOURNAL_ENTRY_MAX_LENGTH }))
    );

    // Mirrors Prisma `MoodType` via MOOD_TYPES
    const zodValidationJournalRequiredMood = z.enum(MOOD_TYPES, {
        errorMap: () => ({
            message: msg("journalMoodInvalid", { label: lbl("mood") }),
        }),
    });

    const zodValidationJournalMood = zodValidationJournalRequiredMood.default(DEFAULT_MOOD);

    const zodValidationJournalTag = zodSanitizeInput(lbl("tag"), locale)(
        z.string()
            .trim()
            .min(1, msg("required", { label: lbl("tag") }))
            .max(JOURNAL_TAG_MAX_LENGTH, msg("tooLong", { label: lbl("tag"), max: JOURNAL_TAG_MAX_LENGTH }))
    );

    const zodValidationJournalDate = buildPastOrTodayDateSchema({
        required: msg("required", { label: lbl("date") }),
        invalidFormat: msg("invalidDateFormat"),
        inFuture: msg("dateInFuture"),
    });

    // ---- Fields that match Prisma `DailyJournal` / `DailyMood` ----

    /** Optional trimmed text, no HTML or links. "", null or undefined mean "no value". */
    const optionalText = (label: string, max: number) =>
        zodSanitizeInput(label, locale)(z.string().trim().max(max, msg("tooLong", { label, max }))).nullish();

    const zodValidationJournalTitle = optionalText(lbl("journalTitle"), JOURNAL_TITLE_MAX_LENGTH);

    const zodValidationJournalContent = zodSanitizeInput(lbl("journalContent"), locale)(
        z.string({ required_error: msg("required", { label: lbl("journalContent") }) })
            .trim()
            .min(1, msg("required", { label: lbl("journalContent") }))
            .max(JOURNAL_CONTENT_MAX_LENGTH, msg("tooLong", { label: lbl("journalContent"), max: JOURNAL_CONTENT_MAX_LENGTH }))
    );

    const zodValidationJournalHighlights = optionalText(lbl("highlights"), JOURNAL_SECTION_MAX_LENGTH);
    const zodValidationJournalGratitude = optionalText(lbl("gratitude"), JOURNAL_SECTION_MAX_LENGTH);
    const zodValidationJournalLessons = optionalText(lbl("lessons"), JOURNAL_SECTION_MAX_LENGTH);

    /** The day's mood (Prisma `DailyMood`); null or left out means "no mood for this day". */
    const zodValidationJournalOptionalMood = zodValidationJournalRequiredMood.nullish();

    /** Every mood of the day, the main one first; an empty list means "no mood for this day". */
    const zodValidationJournalMoods = zodLimitedList(
        z.array(zodValidationJournalRequiredMood),
        JOURNAL_MOODS_MAX,
        msg("tooManyMoods", { max: JOURNAL_MOODS_MAX })
    ).refine((moods) => new Set(moods).size === moods.length, msg("duplicateMood"));

    return {
        zodValidationJournalEntry,
        zodValidationJournalMood,
        zodValidationJournalDate,
        zodValidationJournalTag,
        zodValidationJournalTitle,
        zodValidationJournalContent,
        zodValidationJournalHighlights,
        zodValidationJournalGratitude,
        zodValidationJournalLessons,
        zodValidationJournalOptionalMood,
        zodValidationJournalMoods,
        zodValidationJournalRequiredMood,
    };
};

export type JournalValidation = ReturnType<typeof buildJournalValidation>;

const journalValidationCache = new Map<Locale, JournalValidation>();

/** Returns the journal field schemas for a locale. Built once per locale, then cached. */
export const getJournalValidation = (locale?: Locale): JournalValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = journalValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildJournalValidation(resolved);
        journalValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getJournalValidation("en");

export const zodValidationJournalEntry = defaultSchemas.zodValidationJournalEntry;
export const zodValidationJournalMood = defaultSchemas.zodValidationJournalMood;
export const zodValidationJournalDate = defaultSchemas.zodValidationJournalDate;
export const zodValidationJournalTag = defaultSchemas.zodValidationJournalTag;
export const zodValidationJournalTitle = defaultSchemas.zodValidationJournalTitle;
export const zodValidationJournalContent = defaultSchemas.zodValidationJournalContent;
export const zodValidationJournalOptionalMood = defaultSchemas.zodValidationJournalOptionalMood;
export const zodValidationJournalMoods = defaultSchemas.zodValidationJournalMoods;
export const zodValidationJournalRequiredMood = defaultSchemas.zodValidationJournalRequiredMood;
