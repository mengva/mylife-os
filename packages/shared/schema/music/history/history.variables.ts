import { z } from "zod";
import { getHistoryValidationLabel, getHistoryValidationMessage } from "../../../locale/music";
import type { Locale } from "../../../locale/common/common.locale.type";
import { HISTORY_RANGES } from "./history.constants";

// ==========================================
// Build listening history field schemas for a locale
// ==========================================

const buildHistoryValidation = (locale: Locale) => {
    const zodValidationHistoryRange = z.enum(HISTORY_RANGES, {
        errorMap: () => ({
            message: getHistoryValidationMessage(locale, "invalidOption", {
                label: getHistoryValidationLabel(locale, "range"),
            }),
        }),
    });

    return { zodValidationHistoryRange };
};

export type HistoryValidation = ReturnType<typeof buildHistoryValidation>;

const historyValidationCache = new Map<Locale, HistoryValidation>();

/** Returns the listening history field schemas for a locale. Built once per locale, then cached. */
export const getHistoryValidation = (locale?: Locale): HistoryValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = historyValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildHistoryValidation(resolved);
        historyValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
export const zodValidationHistoryRange = getHistoryValidation("en").zodValidationHistoryRange;
