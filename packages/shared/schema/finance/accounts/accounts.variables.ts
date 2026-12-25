import { z } from "zod";
import {
    getAccountsValidationLabel,
    getAccountsValidationMessage,
    type AccountsValidationLabelKey,
    type AccountsValidationMessageKey,
} from "../../../locale/finance";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getFinanceFieldValidation } from "../finance.variables";
import { CURRENCY_CODE_REGEX, CURRENCY_CODES, FINANCE_AMOUNT_DECIMALS, isOfferedCurrency } from "../finance.constants";
import {
    ACCOUNT_CHANNEL_CODES,
    ACCOUNT_CHANNEL_NAME_MAX_LENGTH,
    ACCOUNT_NAME_MAX_LENGTH,
    ACCOUNT_NUMBER_INPUT_REGEX,
    ACCOUNT_NUMBER_MAX_LENGTH,
    ACCOUNT_NUMBER_MIN_LENGTH,
} from "./accounts.constants";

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

    const currencyNotOfferedMessage = msg("currencyNotOffered", { currencies: CURRENCY_CODES.join(", ") });

    /** A currency from the list, for a new account. */
    const zodValidationOfferedCurrencyCode = zodValidationCurrencyCode.refine((code): boolean => isOfferedCurrency(code), currencyNotOfferedMessage);

    /** A known bank or e-wallet; an empty string means "no channel". */
    const zodValidationAccountChannelCode = z.enum(["", ...ACCOUNT_CHANNEL_CODES], {
        errorMap: () => ({ message: msg("channelRequired") }),
    });

    const zodValidationAccountChannelName = builders.optionalText(lbl("channelName"), ACCOUNT_CHANNEL_NAME_MAX_LENGTH);

    /** Digits; spaces and dashes are removed. An empty string means "no number". */
    const zodValidationAccountNumber = z.string()
        .trim()
        .regex(ACCOUNT_NUMBER_INPUT_REGEX, msg("accountNumberDigits"))
        .transform((value) => value.replace(/[\s-]/g, ""))
        .refine(
            (value) => value === "" || (value.length >= ACCOUNT_NUMBER_MIN_LENGTH && value.length <= ACCOUNT_NUMBER_MAX_LENGTH),
            msg("accountNumberLength", { min: ACCOUNT_NUMBER_MIN_LENGTH, max: ACCOUNT_NUMBER_MAX_LENGTH })
        );

    const zodValidationOpeningBalance = builders.signedAmount(lbl("openingBalance"), FINANCE_AMOUNT_DECIMALS);
    const zodValidationTransferAmount = builders.positiveAmount(lbl("transferAmount"), FINANCE_AMOUNT_DECIMALS);
    const zodValidationReceivedAmount = builders.positiveAmount(lbl("receivedAmount"), FINANCE_AMOUNT_DECIMALS);

    return {
        zodValidationAccountName,
        zodValidationCurrencyCode,
        zodValidationOfferedCurrencyCode,
        zodValidationAccountChannelCode,
        zodValidationAccountChannelName,
        zodValidationAccountNumber,
        zodValidationOpeningBalance,
        zodValidationTransferAmount,
        zodValidationReceivedAmount,
        /** Used by the backend when an account, debt or savings goal is changed to a currency that is not offered. */
        currencyNotOfferedMessage,
        sameAccountMessage: msg("sameAccount"),
        /** For a transfer between two currencies without the amount received (the currencies come from the accounts). */
        receivedAmountRequiredMessage: msg("receivedAmountRequired"),
        missingChannelMessages: { channelCode: msg("channelRequired"), channelName: msg("channelNameRequired") },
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
export const zodValidationAccountChannelCode = defaultSchemas.zodValidationAccountChannelCode;
export const zodValidationAccountChannelName = defaultSchemas.zodValidationAccountChannelName;
export const zodValidationAccountNumber = defaultSchemas.zodValidationAccountNumber;
export const zodValidationOpeningBalance = defaultSchemas.zodValidationOpeningBalance;
export const zodValidationTransferAmount = defaultSchemas.zodValidationTransferAmount;
