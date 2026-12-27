import type { AccountChannelCode, AccountType } from "@workspace/shared/schema/finance";

/** Finance account as returned by the API. Amounts are in its currency. */
export interface FinanceAccountDto {
    id: string;
    name: string;
    type: AccountType;
    currencyCode: string;
    /** Bank or e-wallet of the account; null for cash or when not set. */
    channelCode: AccountChannelCode | null;
    /** Name written by the user when channelCode is OTHER. */
    channelName: string | null;
    /** Digits only. */
    accountNumber: string | null;
    openingBalance: number;
    /** openingBalance + income - expense + transfers in - transfers out */
    balance: number;
    note: string | null;
    isDefault: boolean;
    isActive: boolean;
    createdAt: string;
}

export interface AccountTotalDto {
    currencyCode: string;
    balance: number;
}

export interface FinanceAccountsSummaryDto {
    accounts: FinanceAccountDto[];
    /** Balance of the active accounts, one row per currency. */
    totals: AccountTotalDto[];
}

/** The currency totals and charts are in, and the ones the user can switch to. */
export interface CurrencyChoiceDto {
    currencyCode: string;
    currencies: string[];
}

export interface TransferDto {
    id: string;
    fromAccountId: string;
    fromAccountName: string;
    fromCurrencyCode: string;
    toAccountId: string;
    toAccountName: string;
    toCurrencyCode: string;
    /** Taken out of the first account, in its currency. */
    amount: number;
    /** Added to the second account, in its currency. Null when it is the same as `amount` (one currency). */
    toAmount: number | null;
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
