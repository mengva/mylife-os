// Plain values shared by every finance feature (no Zod, no translated text).
// Enum values mirror the Prisma enums in apps/mylife-os-server/prisma/schema.prisma.

/** Amounts are whole numbers (stored as BigInt). Kept below Number.MAX_SAFE_INTEGER so JSON numbers stay exact. */
export const FINANCE_MAX_AMOUNT = 1_000_000_000_000_000;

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
