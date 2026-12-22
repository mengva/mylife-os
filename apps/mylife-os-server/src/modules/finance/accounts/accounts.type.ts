import type { AccountType } from "@/server/packages/schema/finance";

/** Finance account as returned by the API. Amounts are whole numbers (LAK has no decimals). */
export interface FinanceAccountDto {
    id: string;
    name: string;
    type: AccountType;
    currencyCode: string;
    openingBalance: number;
    /** openingBalance + income - expense + transfers in - transfers out */
    balance: number;
    note: string | null;
    isDefault: boolean;
    isActive: boolean;
    createdAt: string;
}

export interface FinanceAccountsSummaryDto {
    accounts: FinanceAccountDto[];
    /** Sum of balances of active accounts. */
    totalBalance: number;
}

export interface TransferDto {
    id: string;
    fromAccountId: string;
    fromAccountName: string;
    toAccountId: string;
    toAccountName: string;
    amount: number;
    note: string | null;
    /** YYYY-MM-DD */
    transferredAt: string;
}

export interface TransferListDto {
    items: TransferDto[];
    total: number;
    page: number;
    limit: number;
}
