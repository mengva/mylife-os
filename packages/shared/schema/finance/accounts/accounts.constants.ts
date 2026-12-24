// Plain values for finance accounts validation (no Zod, no translated text).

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
