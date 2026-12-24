import type { Locale } from "../../../locale/common/common.locale.type";
import { SETTINGS_SEARCH_MAX_LENGTH } from "../settings.constants";
import { getSettingsFields } from "../settings.variables";
import { ACTIVITY_HISTORY_ENTITY_MAX_LENGTH, AUDIT_ACTIONS } from "./activity-history.constants";

// ==========================================
// Build activity-history field schemas for a locale
// ==========================================

const buildActivityHistoryValidation = (locale: Locale) => {
    const f = getSettingsFields(locale);

    return {
        zodValidationActivityHistorySearch: f.text(f.lbl("search"), SETTINGS_SEARCH_MAX_LENGTH),
        zodValidationActivityHistoryAction: f.enumOf(AUDIT_ACTIONS, f.lbl("action")),
        zodValidationActivityHistoryEntity: f.text(f.lbl("entity"), ACTIVITY_HISTORY_ENTITY_MAX_LENGTH),
        zodValidationActivityHistoryFrom: f.dateTime(f.lbl("fromDate")),
        zodValidationActivityHistoryTo: f.dateTime(f.lbl("toDate")),
        dateRangeMessage: f.msg("dateRangeInvalid"),
    };
};

export type ActivityHistoryFieldValidation = ReturnType<typeof buildActivityHistoryValidation>;

const activityHistoryValidationCache = new Map<Locale, ActivityHistoryFieldValidation>();

/** Returns the activity-history field schemas for a locale. Built once per locale, then cached. */
export const getActivityHistoryFieldValidation = (locale?: Locale): ActivityHistoryFieldValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = activityHistoryValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildActivityHistoryValidation(resolved);
        activityHistoryValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// Backward-compatible exports (English)
const defaultSchemas = getActivityHistoryFieldValidation("en");

export const zodValidationActivityHistoryAction = defaultSchemas.zodValidationActivityHistoryAction;
