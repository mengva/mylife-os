import {
    getSavingsValidationLabel,
    getSavingsValidationMessage,
    type SavingsValidationLabelKey,
    type SavingsValidationMessageKey,
} from "../../../locale/finance";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getFinanceFieldValidation } from "../finance.variables";
import { FINANCE_AMOUNT_DECIMALS } from "../finance.constants";
import { SAVINGS_GOAL_TITLE_MAX_LENGTH } from "./savings.constants";

// ==========================================
// Build savings field schemas for a locale
// ==========================================

const buildSavingsValidation = (locale: Locale) => {
    const msg = (key: SavingsValidationMessageKey, params?: Record<string, string | number>) =>
        getSavingsValidationMessage(locale, key, params);
    const lbl = (key: SavingsValidationLabelKey) => getSavingsValidationLabel(locale, key);
    const { builders } = getFinanceFieldValidation(locale);

    return {
        zodValidationSavingsGoalTitle: builders.requiredText(lbl("goalTitle"), SAVINGS_GOAL_TITLE_MAX_LENGTH),
        zodValidationSavingsTargetAmount: builders.positiveAmount(lbl("targetAmount"), FINANCE_AMOUNT_DECIMALS),
        zodValidationSavingsTargetDate: builders.optionalAnyDate(lbl("targetDate")),
        // Negative = withdrawal, positive = deposit. Zero is rejected.
        zodValidationContributionAmount: builders
            .signedAmount(lbl("contributionAmount"), FINANCE_AMOUNT_DECIMALS)
            .refine((value) => value !== 0, msg("contributionNotZero")),
        zodValidationSavingsAccountAmount: builders.positiveAmount(lbl("accountAmount"), FINANCE_AMOUNT_DECIMALS),
        /** For a contribution with an account in another currency, without the amount in that currency. */
        accountAmountRequiredMessage: msg("accountAmountRequired"),
    };
};

export type SavingsValidation = ReturnType<typeof buildSavingsValidation>;

const savingsValidationCache = new Map<Locale, SavingsValidation>();

/** Returns the savings field schemas for a locale. Built once per locale, then cached. */
export const getSavingsValidation = (locale?: Locale): SavingsValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = savingsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildSavingsValidation(resolved);
        savingsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getSavingsValidation("en");

export const zodValidationSavingsGoalTitle = defaultSchemas.zodValidationSavingsGoalTitle;
export const zodValidationSavingsTargetAmount = defaultSchemas.zodValidationSavingsTargetAmount;
export const zodValidationSavingsTargetDate = defaultSchemas.zodValidationSavingsTargetDate;
export const zodValidationContributionAmount = defaultSchemas.zodValidationContributionAmount;
export const zodValidationSavingsAccountAmount = defaultSchemas.zodValidationSavingsAccountAmount;
