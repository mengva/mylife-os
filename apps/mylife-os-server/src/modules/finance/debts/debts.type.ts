import type { DebtDirection, DebtStatus } from "@/server/packages/schema/finance";

export interface DebtDto {
    id: string;
    direction: DebtDirection;
    personName: string;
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
