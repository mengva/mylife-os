import type { BudgetBucket, DebtDirection, RecurrenceInterval, TransactionType } from "@/server/generated/client";
import type { CategoryColorToken } from "@workspace/shared/schema/finance";
import type { AccountTotalDto, CurrencyChoiceDto } from "../finance/accounts/accounts.type";

// Dashboard DTOs. Dates are "YYYY-MM-DD" (inclusive), instants ISO strings, money numbers.

export interface DashboardRangeDto {
    start: string;
    end: string;
    days: number;
}

export interface DashboardUserDto {
    firstName: string;
    englishFirstName: string | null;
}

export interface DashboardBalanceDto {
    /** Current balance of all active accounts (not limited to the period), one row per currency. */
    totals: AccountTotalDto[];
    accountCount: number;
}

export interface DashboardTotalsDto {
    income: number;
    expense: number;
    /** income - expense */
    net: number;
}

export interface DashboardBucketDto {
    bucket: BudgetBucket;
    amount: number;
    /** Share of all bucketed spending in the period, 0-100. */
    percent: number;
    /** Planned share from the monthly budgets in the period; null when there is no budget. */
    plannedPercent: number | null;
}

export interface DashboardCashFlowPointDto {
    /** "YYYY-MM-DD" for daily points, "YYYY-MM" for monthly points. */
    key: string;
    income: number;
    expense: number;
}

export interface DashboardCashFlowDto {
    granularity: "day" | "month";
    points: DashboardCashFlowPointDto[];
}

export interface DashboardCategoryDto {
    /** null for uncategorised spending and for the folded "Other" row. */
    id: string | null;
    name: string | null;
    color: CategoryColorToken | null;
    amount: number;
    isOther: boolean;
}

export interface DashboardActivityDto {
    id: string;
    title: string;
    startAt: string;
    endAt: string | null;
    isAllDay: boolean;
    isCompleted: boolean;
    categoryName: string | null;
}

export interface DashboardActivitiesDto {
    /** Calendar day the list is for: the period's end date. */
    date: string;
    total: number;
    items: DashboardActivityDto[];
}

export interface DashboardHeatmapDayDto {
    date: string;
    /** 0 = nothing done, 3 = all active habits done. */
    level: 0 | 1 | 2 | 3;
}

export interface DashboardHabitsDto {
    activeHabits: number;
    /** Habits done on the period's end date. */
    doneOnEndDate: number;
    /** Days in a row, ending on the period's end date, with at least one habit done. */
    streak: number;
    heatmap: DashboardHeatmapDayDto[];
}

export type DashboardUpcomingDto =
    | {
        kind: "debt";
        id: string;
        title: string;
        direction: DebtDirection;
        dueDate: string;
        amount: number;
        currencyCode: string;
    }
    | {
        kind: "recurring";
        id: string;
        title: string;
        type: TransactionType;
        interval: RecurrenceInterval;
        dueDate: string;
        /** Before the user's today, and not recorded or skipped yet. */
        isOverdue: boolean;
        amount: number;
        currencyCode: string;
    };

export interface DashboardTransactionDto {
    id: string;
    type: TransactionType;
    amount: number;
    note: string | null;
    date: string;
    categoryName: string | null;
    categoryColor: CategoryColorToken | null;
    accountName: string;
    /** Currency of the account, so of the amount too. */
    currencyCode: string;
}

/**
 * Totals, buckets, cash flow and categories are in `currencyCode` only: amounts in different currencies
 * are never added. Upcoming items and recent transactions each have their own currency.
 */
export interface DashboardSummaryDto extends CurrencyChoiceDto {
    range: DashboardRangeDto;
    previousRange: DashboardRangeDto;
    generatedAt: string;
    user: DashboardUserDto | null;
    balance: DashboardBalanceDto;
    totals: DashboardTotalsDto;
    previousTotals: DashboardTotalsDto;
    /** Percentage change of net savings vs the previous period of the same length; null when not comparable. */
    netChange: number | null;
    buckets: DashboardBucketDto[];
    cashFlow: DashboardCashFlowDto;
    categories: DashboardCategoryDto[];
    activities: DashboardActivitiesDto;
    habits: DashboardHabitsDto;
    upcoming: DashboardUpcomingDto[];
    recentTransactions: DashboardTransactionDto[];
}
