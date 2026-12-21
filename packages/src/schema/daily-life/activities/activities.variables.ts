import { z } from "zod";
import {
    getValidationLabel,
    getValidationMessage,
    type ValidationLabelKey,
    type ValidationMessageKey,
} from "../../../locale/daily-life";
import type { Locale } from "../../../locale/common/common.locale.type";
import { buildPastOrTodayDateSchema, zodSanitizeInput } from "../../common/common.variables";
import {
    ACTIVITY_CATEGORY_MAX_LENGTH,
    ACTIVITY_DESCRIPTION_MAX_LENGTH,
    ACTIVITY_NAME_MAX_LENGTH,
    ACTIVITY_TAG_MAX_LENGTH,
} from "./activities.constants";

// ==========================================
// Build activity field schemas for a locale
// ==========================================

const buildActivitiesValidation = (locale: Locale) => {
    const msg = (key: ValidationMessageKey, params?: Record<string, string | number>) =>
        getValidationMessage(locale, key, params);
    const lbl = (key: ValidationLabelKey) => getValidationLabel(locale, key);

    const zodValidationActivityName = zodSanitizeInput("activity name", locale)(
        z.string().min(1, msg("required", { label: lbl("activityName") }))
            .max(ACTIVITY_NAME_MAX_LENGTH, msg("tooLong", { label: lbl("activityName") }))
    );

    const zodValidationActivityDescription = zodSanitizeInput("activity description", locale)(
        z.string()
            .trim()
            .max(ACTIVITY_DESCRIPTION_MAX_LENGTH, msg("activityDescriptionTooLong", { label: lbl("activityDescription") }))
    );

    const zodValidationActivityCategory = zodSanitizeInput("activity category", locale)(
        z.string()
            .trim()
            .min(1, msg("required", { label: lbl("activityCategory") }))
            .max(ACTIVITY_CATEGORY_MAX_LENGTH, msg("tooLong", { label: lbl("activityCategory") }))
    );

    const zodValidationTag = zodSanitizeInput("activity tag", locale)(
        z.string()
            .trim()
            .min(1, msg("required", { label: lbl("tag") }))
            .max(ACTIVITY_TAG_MAX_LENGTH, msg("tooLong", { label: lbl("tag") }))
    );

    const zodValidationActivityDate = buildPastOrTodayDateSchema({
        required: msg("required", { label: lbl("date") }),
        invalidFormat: msg("invalidDateFormat"),
        inFuture: msg("dateInFuture"),
    });

    return {
        zodValidationActivityName,
        zodValidationActivityDescription,
        zodValidationActivityDate,
        zodValidationActivityCategory,
        zodValidationTag,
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
