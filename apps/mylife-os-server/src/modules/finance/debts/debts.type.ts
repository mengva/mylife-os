import type { DebtDirection, DebtStatus } from "@workspace/shared/schema/finance";

/** The contact a debt is linked to: its current name and photo. */
export interface DebtContactDto {
    id: string;
    name: string;
    avatarUrl: string | null;
}

export interface DebtDto {
    id: string;
    direction: DebtDirection;
    personName: string;
    contact: DebtContactDto | null;
    title: string | null;
    description: string | null;
    /** Currency of every amount of the debt. */
    currencyCode: string;
    principalAmount: number;
    paidAmount: number;
    remainingAmount: number;
    /** YYYY-MM-DD */
    dueDate: string | null;
    status: DebtStatus;
    /** Active, has a due date, and the due date has passed. */
    isOverdue: boolean;
    paymentCount: number;
    createdAt: string;
}

export interface DebtPaymentDto {
    id: string;
    accountId: string;
    accountName: string;
    accountCurrencyCode: string;
    transactionId: string;
    /** Paid off the debt, in the currency of the debt. */
    amount: number;
    /** Taken from (or added to) the account, in its currency. The same as `amount` when both use one currency. */
    accountAmount: number;
    /** YYYY-MM-DD */
    paidAt: string;
    note: string | null;
}

export interface DebtDetailDto extends DebtDto {
    payments: DebtPaymentDto[];
}

export interface DebtTotalDto {
    currencyCode: string;
    iOwe: number;
    owedToMe: number;
}

export interface DebtListDto {
    items: DebtDto[];
    /** Remaining amounts of ACTIVE debts, one row per currency. */
    totals: DebtTotalDto[];
}
