import { z } from "zod";
import {
    getDashboardValidationLabel,
    getDashboardValidationMessage,
    type DashboardValidationLabelKey,
    type DashboardValidationMessageKey,
} from "../../locale/dashboard";
import type { Locale } from "../../locale/common/common.locale.type";
import {
    DASHBOARD_MAX_TIMEZONE_OFFSET_MINUTES,
    isValidDashboardDate,
    normalizeDashboardDate,
} from "./dashboard.constants";

// ==========================================
// Build dashboard field schemas for a locale
// ==========================================

const buildDashboardValidation = (locale: Locale) => {
    const msg = (key: DashboardValidationMessageKey, params?: Record<string, string | number>) =>
        getDashboardValidationMessage(locale, key, params);
    const lbl = (key: DashboardValidationLabelKey) => getDashboardValidationLabel(locale, key);

    /** A real calendar date typed as "YYYY/MM/DD" (or "YYYY-MM-DD"); the output is always "YYYY-MM-DD". */
    const periodDate = (label: string) =>
        z.string({ required_error: msg("required", { label }) })
            .trim()
            .min(1, msg("required", { label }))
            .refine(isValidDashboardDate, msg("invalidDateFormat"))
            .transform(normalizeDashboardDate);

    const tzLabel = lbl("timezoneOffset");
    const tzRange = {
        label: tzLabel,
        min: -DASHBOARD_MAX_TIMEZONE_OFFSET_MINUTES,
        max: DASHBOARD_MAX_TIMEZONE_OFFSET_MINUTES,
    };
    /** Minutes, as returned by `Date.getTimezoneOffset()`; picks the user's calendar day for timed activities. */
    const zodValidationDashboardTimezoneOffset = z
        .number({ invalid_type_error: msg("invalidTimezone", tzRange) })
        .int(msg("invalidTimezone", tzRange))
        .min(tzRange.min, msg("invalidTimezone", tzRange))
        .max(tzRange.max, msg("invalidTimezone", tzRange));

    return {
        zodValidationDashboardStartDate: periodDate(lbl("startDate")),
        zodValidationDashboardEndDate: periodDate(lbl("endDate")),
        zodValidationDashboardTimezoneOffset,
    };
};

export type DashboardValidation = ReturnType<typeof buildDashboardValidation>;

const dashboardValidationCache = new Map<Locale, DashboardValidation>();

/** Returns the dashboard field schemas for a locale. Built once per locale, then cached. */
export const getDashboardFieldValidation = (locale?: Locale): DashboardValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = dashboardValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildDashboardValidation(resolved);
        dashboardValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getDashboardFieldValidation("en");
export const zodValidationDashboardStartDate = defaultSchemas.zodValidationDashboardStartDate;
export const zodValidationDashboardEndDate = defaultSchemas.zodValidationDashboardEndDate;
export const zodValidationDashboardTimezoneOffset = defaultSchemas.zodValidationDashboardTimezoneOffset;
