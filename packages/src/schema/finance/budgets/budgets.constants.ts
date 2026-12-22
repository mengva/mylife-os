// Plain values for finance budgets validation (no Zod, no translated text).

export const BUDGET_MIN_YEAR = 2000;
export const BUDGET_MAX_YEAR = 2100;

/** Same defaults as the MonthlyBudget model in schema.prisma. */
export const DEFAULT_BUDGET_RATIOS = { needsRatio: 40, wantsRatio: 30, savingsRatio: 30 } as const;
