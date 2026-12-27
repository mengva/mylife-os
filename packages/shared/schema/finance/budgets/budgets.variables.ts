import {
    getBudgetsValidationLabel,
    getBudgetsValidationMessage,
    type BudgetsValidationLabelKey,
    type BudgetsValidationMessageKey,
} from "../../../locale/finance";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getFinanceFieldValidation } from "../finance.variables";
import { FINANCE_AMOUNT_DECIMALS } from "../finance.constants";
import { BUDGET_MAX_YEAR, BUDGET_MIN_YEAR } from "./budgets.constants";

// ==========================================
// Build budget field schemas for a locale
// ==========================================

const buildBudgetsValidation = (locale: Locale) => {
    const msg = (key: BudgetsValidationMessageKey, params?: Record<string, string | number>) =>
        getBudgetsValidationMessage(locale, key, params);
    const lbl = (key: BudgetsValidationLabelKey) => getBudgetsValidationLabel(locale, key);
    const { builders } = getFinanceFieldValidation(locale);

    return {
        zodValidationBudgetMonth: builders.integerInRange(lbl("month"), 1, 12),
        zodValidationBudgetYear: builders.integerInRange(lbl("year"), BUDGET_MIN_YEAR, BUDGET_MAX_YEAR),
        zodValidationPlannedIncome: builders.nonNegativeAmount(lbl("plannedIncome"), FINANCE_AMOUNT_DECIMALS),
        zodValidationNeedsRatio: builders.integerInRange(lbl("needsRatio"), 0, 100),
        zodValidationWantsRatio: builders.integerInRange(lbl("wantsRatio"), 0, 100),
        zodValidationSavingsRatio: builders.integerInRange(lbl("savingsRatio"), 0, 100),
        zodValidationPlannedAmount: builders.nonNegativeAmount(lbl("plannedAmount"), FINANCE_AMOUNT_DECIMALS),
        ratiosMustTotal100Message: msg("ratiosMustTotal100"),
    };
};

export type BudgetsValidation = ReturnType<typeof buildBudgetsValidation>;

const budgetsValidationCache = new Map<Locale, BudgetsValidation>();

/** Returns the budget field schemas for a locale. Built once per locale, then cached. */
export const getBudgetsValidation = (locale?: Locale): BudgetsValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = budgetsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildBudgetsValidation(resolved);
        budgetsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getBudgetsValidation("en");

export const zodValidationBudgetMonth = defaultSchemas.zodValidationBudgetMonth;
export const zodValidationBudgetYear = defaultSchemas.zodValidationBudgetYear;
export const zodValidationPlannedIncome = defaultSchemas.zodValidationPlannedIncome;
export const zodValidationNeedsRatio = defaultSchemas.zodValidationNeedsRatio;
export const zodValidationWantsRatio = defaultSchemas.zodValidationWantsRatio;
export const zodValidationSavingsRatio = defaultSchemas.zodValidationSavingsRatio;
export const zodValidationPlannedAmount = defaultSchemas.zodValidationPlannedAmount;
