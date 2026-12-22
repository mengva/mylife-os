import { z } from "zod";
import {
    getAccountsValidationLabel,
    getAccountsValidationMessage,
    type AccountsValidationLabelKey,
    type AccountsValidationMessageKey,
} from "../../../locale/finance";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getFinanceFieldValidation } from "../finance.variables";
import { ACCOUNT_NAME_MAX_LENGTH, CURRENCY_CODE_REGEX } from "./accounts.constants";

// ==========================================
// Build account field schemas for a locale
// ==========================================

const buildAccountsValidation = (locale: Locale) => {
    const msg = (key: AccountsValidationMessageKey, params?: Record<string, string | number>) =>
        getAccountsValidationMessage(locale, key, params);
    const lbl = (key: AccountsValidationLabelKey) => getAccountsValidationLabel(locale, key);
    const { builders } = getFinanceFieldValidation(locale);

    const zodValidationAccountName = builders.requiredText(lbl("accountName"), ACCOUNT_NAME_MAX_LENGTH);

    const zodValidationCurrencyCode = z.string()
        .trim()
        .toUpperCase()
        .regex(CURRENCY_CODE_REGEX, msg("invalidCurrencyCode"));

    const zodValidationOpeningBalance = builders.signedAmount(lbl("openingBalance"));
    const zodValidationTransferAmount = builders.positiveAmount(lbl("transferAmount"));

    return {
        zodValidationAccountName,
        zodValidationCurrencyCode,
        zodValidationOpeningBalance,
        zodValidationTransferAmount,
        sameAccountMessage: msg("sameAccount"),
    };
};

export type AccountsValidation = ReturnType<typeof buildAccountsValidation>;

const accountsValidationCache = new Map<Locale, AccountsValidation>();

/** Returns the account field schemas for a locale. Built once per locale, then cached. */
export const getAccountsValidation = (locale?: Locale): AccountsValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = accountsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildAccountsValidation(resolved);
        accountsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getAccountsValidation("en");

export const zodValidationAccountName = defaultSchemas.zodValidationAccountName;
export const zodValidationCurrencyCode = defaultSchemas.zodValidationCurrencyCode;
export const zodValidationOpeningBalance = defaultSchemas.zodValidationOpeningBalance;
export const zodValidationTransferAmount = defaultSchemas.zodValidationTransferAmount;
