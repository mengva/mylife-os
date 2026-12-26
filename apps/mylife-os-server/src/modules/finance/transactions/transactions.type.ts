import type { BudgetBucket, CategoryColorToken, TransactionType } from "@workspace/shared/schema/finance";

/** Transaction as returned by the API. */
export interface TransactionDto {
    id: string;
    accountId: string;
    accountName: string;
    /** Currency of the account, so of the amounts too. */
    currencyCode: string;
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
    /** True when the row was created by a savings contribution (delete it from Savings). */
    isSavingsContribution: boolean;
    /** Receipts (finance.transactions.attachments). */
    attachmentCount: number;
    createdAt: string;
}

export interface TransactionTotalDto {
    currencyCode: string;
    income: number;
    expense: number;
    /** income - expense */
    net: number;
}

export interface TransactionListDto {
    items: TransactionDto[];
    total: number;
    page: number;
    limit: number;
    /** Totals of every row that matches the filters (not only this page), one row per currency. */
    totals: TransactionTotalDto[];
}
