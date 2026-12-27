import { z } from "zod";
import {
    getValidationLabel,
    getValidationMessage,
    type ValidationLabelKey,
    type ValidationMessageKey,
} from "../../../locale/daily-life";
import type { Locale } from "../../../locale/common/common.locale.type";
import { buildPastOrTodayDateSchema, zodSanitizeInput } from "../../common/common.variables";
import { isValidDateOnly } from "../../personal-growth/personal-growth.variables";
import {
    ACTIVITY_CATEGORY_COLORS,
    ACTIVITY_CATEGORY_MAX_LENGTH,
    ACTIVITY_CATEGORY_NAME_MAX_LENGTH,
    ACTIVITY_DESCRIPTION_MAX_LENGTH,
    ACTIVITY_LOCATION_MAX_LENGTH,
    ACTIVITY_NAME_MAX_LENGTH,
    ACTIVITY_TAG_MAX_LENGTH,
    ACTIVITY_TIME_PATTERN,
    ACTIVITY_TITLE_MAX_LENGTH,
    DEFAULT_ACTIVITY_CATEGORY_COLOR,
} from "./activities.constants";

// ==========================================
// Build activity field schemas for a locale
// ==========================================

const buildActivitiesValidation = (locale: Locale) => {
    const msg = (key: ValidationMessageKey, params?: Record<string, string | number>) =>
        getValidationMessage(locale, key, params);
    const lbl = (key: ValidationLabelKey) => getValidationLabel(locale, key);

    /** Required trimmed text, no HTML or links. */
    const requiredText = (label: string, max: number) =>
        zodSanitizeInput(label, locale)(
            z.string({ required_error: msg("required", { label }) })
                .trim()
                .min(1, msg("required", { label }))
                .max(max, msg("tooLong", { label, max }))
        );

    /** Optional trimmed text, no HTML or links. "", null or undefined mean "no value". */
    const optionalText = (label: string, max: number) =>
        zodSanitizeInput(label, locale)(z.string().trim().max(max, msg("tooLong", { label, max }))).nullish();

    const zodValidationActivityName = zodSanitizeInput(lbl("activityName"), locale)(
        z.string().min(1, msg("required", { label: lbl("activityName") }))
            .max(ACTIVITY_NAME_MAX_LENGTH, msg("tooLong", { label: lbl("activityName"), max: ACTIVITY_NAME_MAX_LENGTH }))
    );

    const zodValidationActivityDescription = zodSanitizeInput(lbl("activityDescription"), locale)(
        z.string()
            .trim()
            .max(ACTIVITY_DESCRIPTION_MAX_LENGTH, msg("activityDescriptionTooLong", { label: lbl("activityDescription"), max: ACTIVITY_DESCRIPTION_MAX_LENGTH }))
    );

    const zodValidationActivityCategory = zodSanitizeInput(lbl("activityCategory"), locale)(
        z.string()
            .trim()
            .min(1, msg("required", { label: lbl("activityCategory") }))
            .max(ACTIVITY_CATEGORY_MAX_LENGTH, msg("tooLong", { label: lbl("activityCategory"), max: ACTIVITY_CATEGORY_MAX_LENGTH }))
    );

    const zodValidationTag = zodSanitizeInput(lbl("tag"), locale)(
        z.string()
            .trim()
            .min(1, msg("required", { label: lbl("tag") }))
            .max(ACTIVITY_TAG_MAX_LENGTH, msg("tooLong", { label: lbl("tag"), max: ACTIVITY_TAG_MAX_LENGTH }))
    );

    const zodValidationActivityDate = buildPastOrTodayDateSchema({
        required: msg("required", { label: lbl("date") }),
        invalidFormat: msg("invalidDateFormat"),
        inFuture: msg("dateInFuture"),
    });

    // ---- Fields that match Prisma `Activity` / `ActivityCategory` ----

    const zodValidationActivityTitle = requiredText(lbl("activityTitle"), ACTIVITY_TITLE_MAX_LENGTH);
    const zodValidationActivityLocation = optionalText(lbl("location"), ACTIVITY_LOCATION_MAX_LENGTH);
    const zodValidationActivityNote = optionalText(lbl("activityDescription"), ACTIVITY_DESCRIPTION_MAX_LENGTH);

    /** ISO 8601 date-time (the client sends `Date.toISOString()`). */
    const dateTime = (label: string) =>
        z.string({ required_error: msg("required", { label }) })
            .datetime({ offset: true, message: msg("invalidDateTime") });

    const zodValidationActivityStartAt = dateTime(lbl("startAt"));
    const zodValidationActivityEndAt = dateTime(lbl("endAt")).nullish();
    const zodValidationActivityRangeFrom = dateTime(lbl("from"));
    const zodValidationActivityRangeTo = dateTime(lbl("to"));

    /** Any real calendar day "YYYY-MM-DD" (activities may be planned in the future). */
    const zodValidationActivityDay = z.string({ required_error: msg("required", { label: lbl("date") }) })
        .trim()
        .min(1, msg("required", { label: lbl("date") }))
        .refine(isValidDateOnly, msg("invalidDateFormat"));

    /** "HH:mm" time, or "" for "not set". */
    const time = () =>
        z.string().trim().refine((value) => value === "" || ACTIVITY_TIME_PATTERN.test(value), msg("invalidTime"));

    const zodValidationActivityStartTime = time();
    const zodValidationActivityEndTime = time();

    const zodValidationActivityCategoryName = requiredText(lbl("categoryName"), ACTIVITY_CATEGORY_NAME_MAX_LENGTH);
    const zodValidationActivityCategoryColor = z
        .enum(ACTIVITY_CATEGORY_COLORS, {
            errorMap: () => ({ message: msg("invalidColor") }),
        })
        .default(DEFAULT_ACTIVITY_CATEGORY_COLOR);

    return {
        zodValidationActivityName,
        zodValidationActivityDescription,
        zodValidationActivityDate,
        zodValidationActivityCategory,
        zodValidationTag,
        zodValidationActivityTitle,
        zodValidationActivityLocation,
        zodValidationActivityNote,
        zodValidationActivityStartAt,
        zodValidationActivityEndAt,
        zodValidationActivityRangeFrom,
        zodValidationActivityRangeTo,
        zodValidationActivityDay,
        zodValidationActivityStartTime,
        zodValidationActivityEndTime,
        zodValidationActivityCategoryName,
        zodValidationActivityCategoryColor,
        endBeforeStartMessage: msg("endBeforeStart", { label: lbl("endAt") }),
        endTimeBeforeStartMessage: msg("endBeforeStart", { label: lbl("endTime") }),
        startTimeRequiredMessage: msg("required", { label: lbl("startTime") }),
        rangeInvalidMessage: msg("rangeInvalid"),
        rangeTooLongMessage: (maxDays: number) => msg("rangeTooLong", { max: maxDays }),
    };
};

export type ActivitiesValidation = ReturnType<typeof buildActivitiesValidation>;

const activitiesValidationCache = new Map<Locale, ActivitiesValidation>();

/** Returns the activity field schemas for a locale. Built once per locale, then cached. */
export const getActivitiesValidation = (locale?: Locale): ActivitiesValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = activitiesValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildActivitiesValidation(resolved);
        activitiesValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getActivitiesValidation("en");

export const zodValidationActivityName = defaultSchemas.zodValidationActivityName;
export const zodValidationActivityDescription = defaultSchemas.zodValidationActivityDescription;
export const zodValidationActivityDate = defaultSchemas.zodValidationActivityDate;
export const zodValidationActivityCategory = defaultSchemas.zodValidationActivityCategory;
export const zodValidationTag = defaultSchemas.zodValidationTag;
export const zodValidationActivityTitle = defaultSchemas.zodValidationActivityTitle;
export const zodValidationActivityLocation = defaultSchemas.zodValidationActivityLocation;
export const zodValidationActivityStartAt = defaultSchemas.zodValidationActivityStartAt;
export const zodValidationActivityEndAt = defaultSchemas.zodValidationActivityEndAt;
export const zodValidationActivityCategoryName = defaultSchemas.zodValidationActivityCategoryName;
export const zodValidationActivityCategoryColor = defaultSchemas.zodValidationActivityCategoryColor;
