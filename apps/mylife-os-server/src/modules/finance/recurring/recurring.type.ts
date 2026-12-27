import type { CategoryColorToken, RecurrenceInterval, TransactionType } from "@workspace/shared/schema/finance";

/** Recurring item as returned by the API. */
export interface RecurringDto {
    id: string;
    title: string;
    type: TransactionType;
    /** Usual amount, in `currencyCode`. */
    amount: number;
    currencyCode: string;
    interval: RecurrenceInterval;
    /** YYYY-MM-DD */
    startDate: string;
    endDate: string | null;
    /** YYYY-MM-DD of the oldest due date not handled yet (in the past = overdue), or null when the item has ended. */
    nextDueDate: string | null;
    /** false = paused */
    isActive: boolean;
    account: { id: string; name: string; currencyCode: string; isActive: boolean } | null;
    category: { id: string; name: string; icon: string | null; color: CategoryColorToken | null } | null;
    createdAt: string;
}

/** One handled due date. Without a transaction it was skipped, or its transaction was deleted later. */
export interface RecurringLogDto {
    id: string;
    /** YYYY-MM-DD */
    dueDate: string;
    transaction: {
        id: string;
        /** In the currency of the account. */
        amount: number;
        currencyCode: string;
        accountName: string;
        /** YYYY-MM-DD */
        transactionAt: string;
    } | null;
}

export interface RecurringHistoryDto {
    items: RecurringLogDto[];
    total: number;
    page: number;
    limit: number;
}

export interface RecurringRecordedDto {
    /** The item, already on its next due date. */
    item: RecurringDto;
    transactionId: string;
}
