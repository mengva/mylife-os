import { z } from "zod";
import {
    getReportsValidationLabel,
    getReportsValidationMessage,
} from "../../locale/reports";
import type { Locale } from "../../locale/common/common.locale.type";
import { REPORT_PERIODS } from "./reports.constants";

// ==========================================
// Build report field schemas for a locale
// ==========================================

const buildReportsValidation = (locale: Locale) => {
    const label = getReportsValidationLabel(locale, "period");
    const zodValidationReportPeriod = z.enum(REPORT_PERIODS, {
        errorMap: () => ({ message: getReportsValidationMessage(locale, "invalidOption", { label }) }),
    });

    return { zodValidationReportPeriod };
};

export type ReportsValidation = ReturnType<typeof buildReportsValidation>;

const reportsValidationCache = new Map<Locale, ReportsValidation>();

/** Returns the report field schemas for a locale. Built once per locale, then cached. */
export const getReportsFieldValidation = (locale?: Locale): ReportsValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = reportsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildReportsValidation(resolved);
        reportsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
export const zodValidationReportPeriod = getReportsFieldValidation("en").zodValidationReportPeriod;
