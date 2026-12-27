import type { BudgetBucket, GoalStatus, MoodType, SongStatus } from "@/server/generated/client";
import type { CategoryColorToken } from "@workspace/shared/schema/finance";
import type { CurrencyChoiceDto } from "../finance/accounts/accounts.type";
import type { ReportPeriod } from "@workspace/shared/schema/reports";

// Report DTOs. Dates are "YYYY-MM-DD" strings, months "YYYY-MM", money numbers.

export interface ReportRangeDto {
    /** First day of the period (inclusive). */
    start: string;
    /** Day after the period ends (exclusive). */
    end: string;
}

export interface ReportFinanceTotalsDto {
    income: number;
    expense: number;
    net: number;
}

export interface ReportTrendPointDto {
    month: string;
    income: number;
    expense: number;
}

export interface ReportCategorySpendDto {
    /** Category id; null for uncategorised spending and for the folded "Other" row. */
    id: string | null;
    name: string | null;
    color: CategoryColorToken | null;
    amount: number;
    isOther: boolean;
}

export interface ReportBucketDto {
    bucket: BudgetBucket;
    actual: number;
    /** Planned amount from the monthly budgets; null when no budget covers the period. */
    planned: number | null;
}

/** Every amount is in `currencyCode`: amounts in different currencies are never added. */
export interface ReportFinanceDto extends CurrencyChoiceDto {
    current: ReportFinanceTotalsDto;
    previous: ReportFinanceTotalsDto;
    change: { income: number | null; expense: number | null; net: number | null };
    /**
     * Share of income kept, as a percentage; null without income. Money moved to a savings goal is kept,
     * and money taken back out of one is not new income.
     */
    savingsRate: number | null;
    trend: ReportTrendPointDto[];
    categories: ReportCategorySpendDto[];
    buckets: ReportBucketDto[];
    unassignedExpense: number;
    plannedIncome: number | null;
}

export interface ReportHabitDto {
    id: string;
    name: string;
    done: number;
    expected: number;
    rate: number;
}

export interface ReportHabitsDto {
    activeHabits: number;
    /** Days in the period so far (today included). */
    days: number;
    /** Days on which at least one habit was completed. */
    activeDays: number;
    /** Completed check-ins as a share of the expected ones (0-100). */
    rate: number;
    top: ReportHabitDto[];
}

export interface ReportGoalDto {
    id: string;
    title: string;
    status: GoalStatus;
    progress: number;
    targetDate: string | null;
}

export interface ReportGoalsDto {
    total: number;
    byStatus: Record<GoalStatus, number>;
    averageProgress: number;
    completedInPeriod: number;
    active: ReportGoalDto[];
}

export interface ReportMoodDto {
    entries: number;
    top: { mood: MoodType; count: number }[];
}

export interface ReportJournalDto {
    entries: number;
    /** Consecutive days with a journal entry, ending today or yesterday. */
    streak: number;
}

export interface ReportSongsDto {
    total: number;
    byStatus: Record<SongStatus, number>;
}

export interface ReportLearningDto {
    sessions: number;
    totalMinutes: number;
    byTopic: { topic: string | null; minutes: number }[];
}

export interface ReportSummaryDto {
    period: ReportPeriod;
    range: ReportRangeDto;
    previousRange: ReportRangeDto;
    generatedAt: string;
    finance: ReportFinanceDto;
    habits: ReportHabitsDto;
    goals: ReportGoalsDto;
    mood: ReportMoodDto;
    journal: ReportJournalDto;
    songs: ReportSongsDto;
    learning: ReportLearningDto;
}
