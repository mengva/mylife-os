import {
    getTransactionsValidationLabel,
    getTransactionsValidationMessage,
    type TransactionsValidationLabelKey,
    type TransactionsValidationMessageKey,
} from "../../../locale/finance";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getFinanceFieldValidation } from "../finance.variables";
import { FINANCE_AMOUNT_DECIMALS } from "../finance.constants";
import { TRANSACTION_SHARED_WITH_MAX_LENGTH } from "./transactions.constants";

// ==========================================
// Build transaction field schemas for a locale
// ==========================================

const buildTransactionsValidation = (locale: Locale) => {
    const msg = (key: TransactionsValidationMessageKey, params?: Record<string, string | number>) =>
        getTransactionsValidationMessage(locale, key, params);
    const lbl = (key: TransactionsValidationLabelKey) => getTransactionsValidationLabel(locale, key);
    const { builders } = getFinanceFieldValidation(locale);

    const zodValidationSharedWith = builders.optionalText(lbl("sharedWith"), TRANSACTION_SHARED_WITH_MAX_LENGTH);
    const zodValidationTotalBillAmount = builders.positiveAmount(lbl("totalBillAmount"), FINANCE_AMOUNT_DECIMALS);

    return {
        zodValidationSharedWith,
        zodValidationTotalBillAmount,
        billLessThanAmountMessage: msg("billLessThanAmount"),
    };
};

export type TransactionsValidation = ReturnType<typeof buildTransactionsValidation>;

const transactionsValidationCache = new Map<Locale, TransactionsValidation>();

/** Returns the transaction field schemas for a locale. Built once per locale, then cached. */
export const getTransactionsValidation = (locale?: Locale): TransactionsValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = transactionsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildTransactionsValidation(resolved);
        transactionsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getTransactionsValidation("en");

export const zodValidationSharedWith = defaultSchemas.zodValidationSharedWith;
export const zodValidationTotalBillAmount = defaultSchemas.zodValidationTotalBillAmount;
