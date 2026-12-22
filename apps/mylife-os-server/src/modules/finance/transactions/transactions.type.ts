import type { BudgetBucket, CategoryColorToken, TransactionType } from "@/server/packages/schema/finance";

/** Transaction as returned by the API. */
export interface TransactionDto {
    id: string;
    accountId: string;
    accountName: string;
    categoryId: string | null;
    categoryName: string | null;
    categoryIcon: string | null;
    categoryColor: CategoryColorToken | null;
    type: TransactionType;
    bucket: BudgetBucket | null;
    amount: number;
    note: string | null;
    totalBillAmount: number | null;
    sharedWith: string | null;
    isSettled: boolean;
    /** YYYY-MM-DD */
    transactionAt: string;
    /** True when the row was created by a debt payment (edit it from Debts). */
    isDebtPayment: boolean;
    createdAt: string;
}

export interface TransactionListDto {
    items: TransactionDto[];
    total: number;
    page: number;
    limit: number;
    /** Totals of every row that matches the filters (not only this page). */
    totals: { income: number; expense: number; net: number };
}
