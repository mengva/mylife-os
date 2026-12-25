// Plain values for finance accounts validation (no Zod, no translated text).
import type { AccountType } from "../finance.constants";

export const ACCOUNT_NAME_MAX_LENGTH = 120;
export const DEFAULT_CURRENCY_CODE = "LAK";
export const CURRENCY_CODE_REGEX = /^[A-Z]{3}$/;

/** Currencies offered in every currency list, in display order. Each needs a "currency.<code>" label in the web locales. */
export const CURRENCY_CODES = [
    "LAK", "THB", "USD", "CNY", "VND", "EUR",
    // Asia
    "KHR", "MMK", "MYR", "SGD", "IDR", "PHP", "BND", "JPY", "KRW", "HKD", "TWD", "INR",
    // Other
    "AUD", "NZD", "GBP", "CHF", "CAD", "RUB", "AED", "SAR",
] as const;
export type CurrencyCode = (typeof CURRENCY_CODES)[number];

/**
 * Banks and e-wallets offered as the channel of an account, in display order. Stored as text in
 * FinanceAccount.channelCode, so a new one needs no migration, only an "accountChannel.<code>"
 * label in the web locales (finance/common). Never remove a code: saved accounts may use it.
 */
export const BANK_CHANNEL_CODES = ["BCEL_ONE", "JDB", "STBANK", "LDB", "APB", "LAOVIETBANK"] as const;
export const WALLET_CHANNEL_CODES = ["U_MONEY", "M_MONEY"] as const;
/** The user writes the name (channelName). */
export const OTHER_CHANNEL_CODE = "OTHER";
export const ACCOUNT_CHANNEL_CODES = [...BANK_CHANNEL_CODES, ...WALLET_CHANNEL_CODES, OTHER_CHANNEL_CODE] as const;
export type AccountChannelCode = (typeof ACCOUNT_CHANNEL_CODES)[number];

export const ACCOUNT_CHANNEL_NAME_MAX_LENGTH = 60;
export const ACCOUNT_NUMBER_MIN_LENGTH = 5;
export const ACCOUNT_NUMBER_MAX_LENGTH = 30;
/** What the user may type; spaces and dashes are removed before saving. */
export const ACCOUNT_NUMBER_INPUT_REGEX = /^[\d\s-]*$/;

/** Cash is not kept in a bank or an app: it has no channel and no account number. */
export const accountTypeHasChannel = (type: AccountType): boolean => type !== "CASH";
export const accountTypeNeedsChannel = (type: AccountType): boolean => type === "BANK" || type === "E_WALLET";

interface AccountChannelFields {
    type: AccountType;
    channelCode?: string | null;
    channelName?: string | null;
}

/** The channel field that is still missing for this account, or null when it is complete. */
export const missingChannelField = ({ type, channelCode, channelName }: AccountChannelFields): "channelCode" | "channelName" | null => {
    if (!accountTypeHasChannel(type)) return null;
    if (!channelCode) return accountTypeNeedsChannel(type) ? "channelCode" : null;
    return channelCode === OTHER_CHANNEL_CODE && !channelName?.trim() ? "channelName" : null;
};
