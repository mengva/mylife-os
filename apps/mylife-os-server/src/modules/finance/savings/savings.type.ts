export interface SavingsGoalDto {
    id: string;
    title: string;
    description: string | null;
    targetAmount: number;
    /** YYYY-MM-DD */
    targetDate: string | null;
    isCompleted: boolean;
    /** Sum of all contributions (withdrawals are negative). */
    savedAmount: number;
    /** 0-100 */
    progress: number;
    createdAt: string;
}

export interface SavingsContributionDto {
    id: string;
    amount: number;
    note: string | null;
    /** YYYY-MM-DD */
    contributedAt: string;
}

export interface SavingsGoalDetailDto extends SavingsGoalDto {
    contributions: SavingsContributionDto[];
}

export interface SavingsSummaryDto {
    goals: SavingsGoalDto[];
    totals: { saved: number; target: number; completed: number };
}
