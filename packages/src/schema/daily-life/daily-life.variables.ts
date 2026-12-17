import { z } from "zod";
import {
    getValidationLabel as getActivityValidationLabel,
    getValidationMessage as getActivityValidationMessage,
    type ValidationMessageKey as ActivityMessageKey,
    getJournalValidationLabel,
    getJournalValidationMessage,
    type JournalValidationMessageKey,
} from "../../locale/daily-life";
import type { Locale } from "../../locale/locale.type";
import { DEFAULT_MOOD, MOOD_TYPES } from "../../emoji/mood.constants";
import { zodSanitizeInput } from "../schema.constants";

// ==========================================
// Shared helpers
// ==========================================

// UTC+14 is the furthest-ahead timezone, so a user's local "today"
// is never rejected as "in the future" just because UTC is still yesterday.
const MAX_TZ_OFFSET_MS = 14 * 60 * 60 * 1000;

const buildPastOrTodayDateSchema = (messages: {
    required: string;
    invalidFormat: string;
    inFuture: string;
}) =>
    z.string()
        .trim()
        .min(1, messages.required)
        .regex(/^\d{4}-\d{2}-\d{2}$/, messages.invalidFormat)
        .refine((val) => {
            const date = new Date(`${val}T00:00:00.000Z`);
            return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(val);
        }, messages.invalidFormat)
        .refine((val) => {
            const date = new Date(`${val}T00:00:00.000Z`);
            return date.getTime() <= Date.now() + MAX_TZ_OFFSET_MS;
        }, messages.inFuture);

// ==========================================
// Build daily-life validation schemas for a locale
// ==========================================

const buildDailyLifeValidation = (locale: Locale) => {
    const activityMsg = (
        key: ActivityMessageKey,
        params?: Record<string, string | number>,
    ) => getActivityValidationMessage(locale, key, params);
    const activityLabel = (
        key: "input" | "date" | "activityName" | "activityDescription" | "activityCategory" | "tag",
    ) => getActivityValidationLabel(locale, key);
    const journalMsg = (
        key: JournalValidationMessageKey,
        params?: Record<string, string | number>,
    ) => getJournalValidationMessage(locale, key, params);
    const journalLabel = (key: "input" | "date" | "journalEntry" | "mood" | "tag") =>
        getJournalValidationLabel(locale, key);


    const activityNameSchema = zodSanitizeInput("activity name", locale)(
        z.string().min(1, activityMsg("required", { label: activityLabel("activityName") }))
            .max(120, activityMsg("tooLong", { label: activityLabel("activityName") }))
    )

    const activityDescriptionSchema = zodSanitizeInput("activity description", locale)(
        z.string()
            .trim()
            .max(500, activityMsg("activityDescriptionTooLong", { label: activityLabel("activityDescription") }))
    )

    const activityCategorySchema = zodSanitizeInput("activity category", locale)(
        z.string()
            .trim()
            .min(1, activityMsg("required", { label: activityLabel("activityCategory") }))
            .max(80, activityMsg("tooLong", { label: activityLabel("activityCategory") }))
    )

    const activityTagSchema = zodSanitizeInput("activity tag", locale)(
        z.string()
            .trim()
            .min(1, activityMsg("required", { label: activityLabel("tag") }))
            .max(50, activityMsg("tooLong", { label: activityLabel("tag") }))
    )

    const activityDateSchema = buildPastOrTodayDateSchema({
        required: activityMsg("required", { label: activityLabel("date") }),
        invalidFormat: activityMsg("invalidDateFormat"),
        inFuture: activityMsg("dateInFuture"),
    });

    // ---------- Journal ----------

    const journalEntrySchema = zodSanitizeInput("journal entry", locale)(
        z.string()
            .trim()
            .min(1, journalMsg("required", { label: journalLabel("journalEntry") }))
            .max(2000, journalMsg("journalEntryTooLong", { label: journalLabel("journalEntry") }))
    )

    // Mirrors Prisma `MoodType` via MOOD_TYPES
    const journalMoodSchema = z
        .enum(MOOD_TYPES, {
            errorMap: () => ({
                message: journalMsg("journalMoodInvalid", { label: journalLabel("mood") }),
            }),
        })
        .default(DEFAULT_MOOD);

    const journalTagSchema = zodSanitizeInput("journal tag", locale)(
        z.string()
            .trim()
            .min(1, journalMsg("required", { label: journalLabel("tag") }))
            .max(50, journalMsg("tooLong", { label: journalLabel("tag") }))
    )

    const journalDateSchema = buildPastOrTodayDateSchema({
        required: journalMsg("required", { label: journalLabel("date") }),
        invalidFormat: journalMsg("invalidDateFormat"),
        inFuture: journalMsg("dateInFuture"),
    });

    return {
        zodValidationActivityName: activityNameSchema,
        zodValidationActivityDescription: activityDescriptionSchema,
        zodValidationActivityDate: activityDateSchema,
        zodValidationActivityCategory: activityCategorySchema,
        zodValidationTag: activityTagSchema,
        zodValidationJournalEntry: journalEntrySchema,
        zodValidationJournalMood: journalMoodSchema,
        zodValidationJournalDate: journalDateSchema,
        zodValidationJournalTag: journalTagSchema,
    };
};

// ==========================================
// Cache for locale-specific schemas
// ==========================================

const dailyLifeValidationCache = new Map<Locale, ReturnType<typeof buildDailyLifeValidation>>();

/**
 * Returns the daily-life validation schemas for a locale. Built once per locale, then cached.
 */
export const getDailyLifeValidation = (locale?: Locale) => {
    const resolved = (locale ?? "en") as Locale;
    const cached = dailyLifeValidationCache.get(resolved);
    if (cached) return cached;

    const schemas = buildDailyLifeValidation(resolved);
    dailyLifeValidationCache.set(resolved, schemas);
    return schemas;
};

// ==========================================
// Backward-compatible exports (English default)
// ==========================================

const defaultSchemas = getDailyLifeValidation("en" as Locale);

export const zodValidationActivityName = defaultSchemas.zodValidationActivityName;
export const zodValidationActivityDescription = defaultSchemas.zodValidationActivityDescription;
export const zodValidationActivityDate = defaultSchemas.zodValidationActivityDate;
export const zodValidationActivityCategory = defaultSchemas.zodValidationActivityCategory;
export const zodValidationTag = defaultSchemas.zodValidationTag;
export const zodValidationJournalEntry = defaultSchemas.zodValidationJournalEntry;
export const zodValidationJournalMood = defaultSchemas.zodValidationJournalMood;
export const zodValidationJournalDate = defaultSchemas.zodValidationJournalDate;
export const zodValidationJournalTag = defaultSchemas.zodValidationJournalTag;