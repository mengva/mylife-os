import type { BudgetBucket, CategoryColorToken } from "@workspace/shared/schema/finance";

export interface MonthlyBudgetDto {
    id: string;
    plannedIncomeAmount: number;
    needsRatio: number;
    wantsRatio: number;
    savingsRatio: number;
}

export interface CategoryBudgetDto {
    id: string;
    categoryId: string;
    categoryName: string;
    categoryIcon: string | null;
    categoryColor: CategoryColorToken | null;
    bucket: BudgetBucket | null;
    plannedAmount: number;
    /** Expense in this category during the month. */
    spent: number;
}

export interface BudgetBucketActualDto {
    bucket: BudgetBucket | "UNASSIGNED";
    /** plannedIncome * ratio / 100 (0 for UNASSIGNED). */
    planned: number;
    spent: number;
}

export interface BudgetMonthDto {
    month: number;
    year: number;
    /** Currency of every amount below; only accounts in this currency are counted. */
    currencyCode: string;
    /** null when no budget was saved for this month and currency yet. */
    budget: MonthlyBudgetDto | null;
    actual: { income: number; expense: number };
    buckets: BudgetBucketActualDto[];
    categories: CategoryBudgetDto[];
}
