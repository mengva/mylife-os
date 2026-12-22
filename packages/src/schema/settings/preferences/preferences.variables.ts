import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getSettingsFields } from "../settings.variables";
import {
    PREFERENCE_CURRENCIES,
    PREFERENCE_DATE_FORMATS,
    PREFERENCE_LOCALES,
    PREFERENCE_THEMES,
    PREFERENCE_TIMEZONES,
    PREFERENCE_WEEK_STARTS,
    type PreferenceWeekStartValue,
} from "./preferences.constants";

// ==========================================
// Build preference field schemas for a locale
// ==========================================

const buildPreferencesValidation = (locale: Locale) => {
    const f = getSettingsFields(locale);
    const weekStartMessage = f.msg("invalidOption", { label: f.lbl("weekStartsOn") });

    return {
        zodValidationPreferenceCurrency: f.enumOf(PREFERENCE_CURRENCIES, f.lbl("currency")),
        zodValidationPreferenceLocale: f.enumOf(PREFERENCE_LOCALES, f.lbl("language")),
        zodValidationPreferenceTimezone: f.enumOf(PREFERENCE_TIMEZONES, f.lbl("timezone")),
        zodValidationPreferenceDateFormat: f.enumOf(PREFERENCE_DATE_FORMATS, f.lbl("dateFormat")),
        zodValidationPreferenceTheme: f.enumOf(PREFERENCE_THEMES, f.lbl("theme")),
        zodValidationPreferenceWeekStart: z
            .number({ invalid_type_error: weekStartMessage, required_error: weekStartMessage })
            .int(weekStartMessage)
            .refine(
                (value): value is PreferenceWeekStartValue =>
                    (PREFERENCE_WEEK_STARTS as readonly number[]).includes(value),
                weekStartMessage
            ),
    };
};

export type PreferencesFieldValidation = ReturnType<typeof buildPreferencesValidation>;

const preferencesValidationCache = new Map<Locale, PreferencesFieldValidation>();

/** Returns the preference field schemas for a locale. Built once per locale, then cached. */
export const getPreferencesFieldValidation = (locale?: Locale): PreferencesFieldValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = preferencesValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildPreferencesValidation(resolved);
        preferencesValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// Backward-compatible exports (English)
const defaultSchemas = getPreferencesFieldValidation("en");

export const zodValidationPreferenceCurrency = defaultSchemas.zodValidationPreferenceCurrency;
export const zodValidationPreferenceLocale = defaultSchemas.zodValidationPreferenceLocale;
export const zodValidationPreferenceTheme = defaultSchemas.zodValidationPreferenceTheme;
