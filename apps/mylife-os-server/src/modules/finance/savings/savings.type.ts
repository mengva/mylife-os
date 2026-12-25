export interface SavingsGoalDto {
    id: string;
    title: string;
    description: string | null;
    /** Currency of every amount of the goal. */
    currencyCode: string;
    targetAmount: number;
    /** YYYY-MM-DD */
    targetDate: string | null;
    isCompleted: boolean;
    /** Sum of all contributions (withdrawals are negative). */
    savedAmount: number;
    contributionCount: number;
    /** 0-100 */
    progress: number;
    createdAt: string;
}

export interface SavingsContributionDto {
    id: string;
    /** In the currency of the goal; negative = withdrawal. */
    amount: number;
    /** The account the money moved from or to; null when none was chosen. */
    accountId: string | null;
    accountName: string | null;
    accountCurrencyCode: string | null;
    /** Moved on the account, in its currency (always positive). Null without a transaction. */
    accountAmount: number | null;
    note: string | null;
    /** YYYY-MM-DD */
    contributedAt: string;
}

export interface SavingsGoalDetailDto extends SavingsGoalDto {
    contributions: SavingsContributionDto[];
}

export interface SavingsTotalDto {
    currencyCode: string;
    saved: number;
    target: number;
}

export interface SavingsSummaryDto {
    goals: SavingsGoalDto[];
    /** One row per currency. */
    totals: SavingsTotalDto[];
    completedCount: number;
}
