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
    transactionId: string;
    amount: number;
    /** YYYY-MM-DD */
    paidAt: string;
    note: string | null;
}

export interface DebtDetailDto extends DebtDto {
    payments: DebtPaymentDto[];
}

export interface DebtListDto {
    items: DebtDto[];
    /** Remaining amounts of ACTIVE debts. */
    totals: { iOwe: number; owedToMe: number };
}
