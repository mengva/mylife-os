// Plain values shared by every finance feature (no Zod, no translated text).
// Enum values mirror the Prisma enums in apps/mylife-os-server/prisma/schema.prisma.

/** Largest amount. With 2 decimals it stays below Number.MAX_SAFE_INTEGER, so JSON numbers stay exact. */
export const FINANCE_MAX_AMOUNT = 10_000_000_000_000;

/** Decimals the amount columns keep. A currency can allow fewer: see currencyDecimals. */
export const FINANCE_AMOUNT_DECIMALS = 2;

export const DEFAULT_CURRENCY_CODE = "LAK";
export const CURRENCY_CODE_REGEX = /^[A-Z]{3}$/;

/**
 * Currencies offered in every currency list, in display order. Each needs a "currency.<code>" label
 * in the web locales. Accounts saved before with another code keep it.
 */
export const CURRENCY_CODES = ["LAK", "THB", "USD"] as const;
export type CurrencyCode = (typeof CURRENCY_CODES)[number];

export const isOfferedCurrency = (code: string): code is CurrencyCode => (CURRENCY_CODES as readonly string[]).includes(code);

/** Decimals an amount can have in this currency: kip has no cents. */
export const currencyDecimals = (currencyCode: string): number =>
    currencyCode === "LAK" ? 0 : FINANCE_AMOUNT_DECIMALS;

/** True when the value has at most this many decimals (0.1 + 0.2 has more). */
export const hasAtMostDecimals = (value: number, decimals: number): boolean => Number(value.toFixed(decimals)) === value;

export const FINANCE_NOTE_MAX_LENGTH = 500;
export const FINANCE_DESCRIPTION_MAX_LENGTH = 1000;
export const FINANCE_SEARCH_MAX_LENGTH = 100;
export const FINANCE_DEFAULT_PAGE_SIZE = 20;
export const FINANCE_MAX_PAGE_SIZE = 100;

export const FINANCE_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const ACCOUNT_TYPES = ["CASH", "BANK", "E_WALLET", "SAVINGS", "OTHER"] as const;
export const CATEGORY_TYPES = ["INCOME", "EXPENSE"] as const;
export const TRANSACTION_TYPES = ["INCOME", "EXPENSE"] as const;
export const BUDGET_BUCKETS = ["NEEDS", "WANTS", "SAVINGS"] as const;
export const DEBT_DIRECTIONS = ["MONEY_I_OWE", "MONEY_OWED_TO_ME"] as const;
export const DEBT_STATUSES = ["ACTIVE", "PAID", "CANCELLED"] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number];
export type CategoryType = (typeof CATEGORY_TYPES)[number];
export type TransactionType = (typeof TRANSACTION_TYPES)[number];
export type BudgetBucket = (typeof BUDGET_BUCKETS)[number];
export type DebtDirection = (typeof DEBT_DIRECTIONS)[number];
export type DebtStatus = (typeof DEBT_STATUSES)[number];

/**
 * Category colors are stored as theme token names, never as hex values,
 * so they follow the active palette and light/dark mode.
 */
export const CATEGORY_COLOR_TOKENS = [
    "brand",
    "needs",
    "wants",
    "savings",
    "income",
    "expense",
    "accent-2",
    "health",
] as const;

export type CategoryColorToken = (typeof CATEGORY_COLOR_TOKENS)[number];

/** True when `value` is a real calendar date in YYYY-MM-DD form. */
export const isValidDateOnly = (value: string): boolean => {
    if (!FINANCE_DATE_ONLY_REGEX.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};
