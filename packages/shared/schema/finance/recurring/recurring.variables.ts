import { z } from "zod";
import {
    getFinanceValidationMessage,
    getRecurringValidationLabel,
    getRecurringValidationMessage,
    type RecurringValidationLabelKey,
    type RecurringValidationMessageKey,
} from "../../../locale/finance";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getFinanceFieldValidation } from "../finance.variables";
import { FINANCE_AMOUNT_DECIMALS } from "../finance.constants";
import { RECURRENCE_INTERVALS, RECURRING_TITLE_MAX_LENGTH } from "./recurring.constants";

// ==========================================
// Build recurring item field schemas for a locale
// ==========================================

const buildRecurringValidation = (locale: Locale) => {
    const msg = (key: RecurringValidationMessageKey, params?: Record<string, string | number>) =>
        getRecurringValidationMessage(locale, key, params);
    const lbl = (key: RecurringValidationLabelKey) => getRecurringValidationLabel(locale, key);
    const { builders } = getFinanceFieldValidation(locale);

    return {
        zodValidationRecurringTitle: builders.requiredText(lbl("title"), RECURRING_TITLE_MAX_LENGTH),
        zodValidationRecurringAmount: builders.positiveAmount(lbl("amount"), FINANCE_AMOUNT_DECIMALS),
        zodValidationRecurringAccountAmount: builders.positiveAmount(lbl("accountAmount"), FINANCE_AMOUNT_DECIMALS),
        zodValidationRecurrenceInterval: z.enum(RECURRENCE_INTERVALS, {
            errorMap: () => ({ message: getFinanceValidationMessage(locale, "invalidOption", { label: lbl("interval") }) }),
        }),
        zodValidationRecurringStartDate: builders.anyDate(lbl("startDate")),
        zodValidationRecurringEndDate: builders.optionalAnyDate(lbl("endDate")),
        zodValidationRecurringDueDate: builders.anyDate(lbl("dueDate")),
        /** Also used by the backend, which checks the dates again after merging an update. */
        endBeforeStartMessage: msg("endBeforeStart"),
        /** For recording into an account in another currency without the amount in that currency. */
        recurringAccountAmountRequiredMessage: msg("accountAmountRequired"),
    };
};

export type RecurringValidation = ReturnType<typeof buildRecurringValidation>;

const recurringValidationCache = new Map<Locale, RecurringValidation>();

/** Returns the recurring item field schemas for a locale. Built once per locale, then cached. */
export const getRecurringValidation = (locale?: Locale): RecurringValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = recurringValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildRecurringValidation(resolved);
        recurringValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getRecurringValidation("en");

export const zodValidationRecurringTitle = defaultSchemas.zodValidationRecurringTitle;
export const zodValidationRecurringAmount = defaultSchemas.zodValidationRecurringAmount;
export const zodValidationRecurrenceInterval = defaultSchemas.zodValidationRecurrenceInterval;
export const zodValidationRecurringStartDate = defaultSchemas.zodValidationRecurringStartDate;
export const zodValidationRecurringEndDate = defaultSchemas.zodValidationRecurringEndDate;
