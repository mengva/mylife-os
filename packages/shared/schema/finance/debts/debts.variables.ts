import {
    getDebtsValidationLabel,
    getDebtsValidationMessage,
    type DebtsValidationLabelKey,
    type DebtsValidationMessageKey,
} from "../../../locale/finance";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getFinanceFieldValidation } from "../finance.variables";
import { FINANCE_AMOUNT_DECIMALS } from "../finance.constants";
import { DEBT_PERSON_NAME_MAX_LENGTH, DEBT_TITLE_MAX_LENGTH } from "./debts.constants";

// ==========================================
// Build debt field schemas for a locale
// ==========================================

const buildDebtsValidation = (locale: Locale) => {
    const msg = (key: DebtsValidationMessageKey, params?: Record<string, string | number>) =>
        getDebtsValidationMessage(locale, key, params);
    const lbl = (key: DebtsValidationLabelKey) => getDebtsValidationLabel(locale, key);
    const { builders } = getFinanceFieldValidation(locale);

    return {
        zodValidationDebtPersonName: builders.requiredText(lbl("personName"), DEBT_PERSON_NAME_MAX_LENGTH),
        zodValidationDebtTitle: builders.optionalText(lbl("debtTitle"), DEBT_TITLE_MAX_LENGTH),
        zodValidationDebtPrincipalAmount: builders.positiveAmount(lbl("principalAmount"), FINANCE_AMOUNT_DECIMALS),
        zodValidationDebtDueDate: builders.optionalAnyDate(lbl("dueDate")),
        zodValidationDebtPaymentAmount: builders.positiveAmount(lbl("paymentAmount"), FINANCE_AMOUNT_DECIMALS),
        zodValidationDebtAccountAmount: builders.positiveAmount(lbl("accountAmount"), FINANCE_AMOUNT_DECIMALS),
        /** Used by the backend when a payment is larger than the remaining balance. */
        paymentExceedsRemainingMessage: msg("paymentExceedsRemaining"),
        /** For a payment from an account in another currency without the amount in that currency. */
        accountAmountRequiredMessage: msg("accountAmountRequired"),
    };
};

export type DebtsValidation = ReturnType<typeof buildDebtsValidation>;

const debtsValidationCache = new Map<Locale, DebtsValidation>();

/** Returns the debt field schemas for a locale. Built once per locale, then cached. */
export const getDebtsValidation = (locale?: Locale): DebtsValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = debtsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildDebtsValidation(resolved);
        debtsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getDebtsValidation("en");

export const zodValidationDebtPersonName = defaultSchemas.zodValidationDebtPersonName;
export const zodValidationDebtTitle = defaultSchemas.zodValidationDebtTitle;
export const zodValidationDebtPrincipalAmount = defaultSchemas.zodValidationDebtPrincipalAmount;
export const zodValidationDebtDueDate = defaultSchemas.zodValidationDebtDueDate;
export const zodValidationDebtPaymentAmount = defaultSchemas.zodValidationDebtPaymentAmount;
