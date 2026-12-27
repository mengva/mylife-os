import type { BudgetBucket, GoalStatus, SongStatus } from "@/server/generated/client";
import {
    REPORT_PERIOD_MONTHS,
    REPORT_TOP_CATEGORIES,
    REPORT_TOP_ITEMS,
    REPORT_TOP_MOODS,
    REPORT_TREND_MONTHS,
    type ZodValidationReportSummary,
} from "@workspace/shared/schema/reports";
import { FinanceAccountsServices } from "../finance/accounts/accounts.services";
import { FinanceBudgetsRepository } from "../finance/budgets/budgets.repository";
import { roundToCurrency, sumAmounts, toCategoryColorToken, toNumberAmount, userToday } from "../finance/finance.utils";
import { ReportsRepository as Repo } from "./reports.repository";
import type {
    ReportBucketDto,
    ReportCategorySpendDto,
    ReportFinanceDto,
    ReportFinanceTotalsDto,
    ReportGoalsDto,
    ReportHabitsDto,
    ReportJournalDto,
    ReportLearningDto,
    ReportMoodDto,
    ReportSongsDto,
    ReportSummaryDto,
} from "./reports.type";
import {
    addDays,
    daysBetween,
    monthStart,
    percentChange,
    toDateKey,
    toMonthKey,
    type ReportsActor,
} from "./reports.utils";

const BUCKETS: BudgetBucket[] = ["NEEDS", "WANTS", "SAVINGS"];
const GOAL_STATUSES: GoalStatus[] = ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
const SONG_STATUSES: SongStatus[] = ["IDEA", "WRITING", "RECORDING", "FINISHED"];
/** How far back the journal streak looks. */
const STREAK_LOOKBACK_DAYS = 400;
const MINUTE_MS = 60_000;

interface Range {
    start: Date;
    end: Date;
}

/** The same calendar days as moments on the user's clock, for columns that hold the time something happened. */
const asMoments = ({ start, end }: Range, timezoneOffset = 0): Range => ({
    start: new Date(start.getTime() + timezoneOffset * MINUTE_MS),
    end: new Date(end.getTime() + timezoneOffset * MINUTE_MS),
});

const minDate = (a: Date, b: Date) => (a < b ? a : b);
const maxDate = (a: Date, b: Date) => (a > b ? a : b);

/** The (month, year) pairs a range covers. */
const monthsIn = ({ start, end }: Range) => {
    const months: { month: number; year: number }[] = [];
    for (let d = start; d < end; d = monthStart(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)) {
        months.push({ month: d.getUTCMonth() + 1, year: d.getUTCFullYear() });
    }
    return months;
};

async function financeTotals(userId: string, currencyCode: string, { start, end }: Range): Promise<ReportFinanceTotalsDto> {
    const rows = await FinanceBudgetsRepository.sumByType(userId, currencyCode, start, end);
    const income = toNumberAmount(rows.find((r) => r.type === "INCOME")?._sum.amount);
    const expense = toNumberAmount(rows.find((r) => r.type === "EXPENSE")?._sum.amount);
    return { income, expense, net: sumAmounts([income, -expense]) };
}

/** Net amount moved to savings goals, and what of it came back out. */
async function savingsMoved(userId: string, currencyCode: string, { start, end }: Range) {
    const rows = await FinanceBudgetsRepository.sumSavingsByType(userId, currencyCode, start, end);
    const deposited = toNumberAmount(rows.find((r) => r.type === "EXPENSE")?._sum.amount);
    const withdrawn = toNumberAmount(rows.find((r) => r.type === "INCOME")?._sum.amount);
    return { net: sumAmounts([deposited, -withdrawn]), withdrawn };
}

export class ReportsServices {
    /** Everything the reports page shows, for the chosen period (calendar months of the user). */
    static async summary(actor: ReportsActor, input: ZodValidationReportSummary): Promise<ReportSummaryDto> {
        const now = new Date();
        const today = userToday(input.timezoneOffset, now);
        const year = today.getUTCFullYear();
        const month = today.getUTCMonth() + 1;
        const months = REPORT_PERIOD_MONTHS[input.period];

        const current: Range = { start: monthStart(year, month, -(months - 1)), end: monthStart(year, month, 1) };
        const previous: Range = { start: monthStart(year, month, -(2 * months - 1)), end: current.start };
        // Days that have happened so far (future days of the current month do not count).
        const elapsed: Range = { start: current.start, end: minDate(current.end, addDays(today, 1)) };

        const [finance, habits, goals, mood, journal, songs, learning] = await Promise.all([
            this.finance(actor.userId, input.currencyCode, current, previous, year, month),
            this.habits(actor.userId, elapsed),
            this.goals(actor.userId, asMoments(current, input.timezoneOffset)),
            this.mood(actor.userId, current),
            this.journal(actor.userId, current, today),
            this.songs(actor.userId),
            this.learning(actor.userId, current),
        ]);

        return {
            period: input.period,
            range: { start: toDateKey(current.start), end: toDateKey(current.end) },
            previousRange: { start: toDateKey(previous.start), end: toDateKey(previous.end) },
            generatedAt: now.toISOString(),
            finance,
            habits,
            goals,
            mood,
            journal,
            songs,
            learning,
        };
    }

    private static async finance(
        userId: string,
        chosenCurrency: string | undefined,
        current: Range,
        previous: Range,
        year: number,
        month: number
    ): Promise<ReportFinanceDto> {
        const choice = await FinanceAccountsServices.chooseCurrency(userId, chosenCurrency);
        const { currencyCode } = choice;
        const trendRanges: Range[] = Array.from({ length: REPORT_TREND_MONTHS }, (_, i) => {
            const offset = i - (REPORT_TREND_MONTHS - 1);
            return { start: monthStart(year, month, offset), end: monthStart(year, month, offset + 1) };
        });

        const [now, before, trend, byBucket, byCategory, budgets, savings] = await Promise.all([
            financeTotals(userId, currencyCode, current),
            financeTotals(userId, currencyCode, previous),
            Promise.all(trendRanges.map((range) => financeTotals(userId, currencyCode, range))),
            FinanceBudgetsRepository.sumExpenseByBucket(userId, currencyCode, current.start, current.end),
            FinanceBudgetsRepository.sumExpenseByCategory(userId, currencyCode, current.start, current.end),
            Repo.findBudgets(userId, currencyCode, monthsIn(current)),
            savingsMoved(userId, currencyCode, current),
        ]);
        const earned = sumAmounts([now.income, -savings.withdrawn]);

        // Spending by category: largest first, top N named, the rest folded into "Other".
        const ranked = byCategory
            .map((r) => ({ id: r.categoryId, amount: toNumberAmount(r._sum.amount) }))
            .filter((r) => r.amount > 0)
            .sort((a, b) => b.amount - a.amount);
        const shown = ranked.slice(0, REPORT_TOP_CATEGORIES);
        const rest = sumAmounts(ranked.slice(REPORT_TOP_CATEGORIES).map((r) => r.amount));
        const categoryRows = await Repo.findCategories(
            userId,
            shown.map((r) => r.id).filter((id): id is string => id !== null)
        );
        const categoryById = new Map(categoryRows.map((c) => [c.id, c]));
        const categories: ReportCategorySpendDto[] = shown.map((r) => {
            const category = r.id ? categoryById.get(r.id) : undefined;
            return {
                id: r.id,
                name: category?.name ?? null,
                color: toCategoryColorToken(category?.color),
                amount: r.amount,
                isOther: false,
            };
        });
        if (rest > 0) categories.push({ id: null, name: null, color: null, amount: rest, isOther: true });

        // Budget buckets: planned = each month's planned income x bucket ratio.
        const ratioKey = { NEEDS: "needsRatio", WANTS: "wantsRatio", SAVINGS: "savingsRatio" } as const;
        const hasBudget = budgets.length > 0;
        const plannedIncome = hasBudget
            ? sumAmounts(budgets.map((b) => toNumberAmount(b.plannedIncomeAmount)))
            : null;
        const buckets: ReportBucketDto[] = BUCKETS.map((bucket) => ({
            bucket,
            actual: toNumberAmount(byBucket.find((r) => r.bucket === bucket)?._sum.amount),
            planned: hasBudget
                ? roundToCurrency(
                    budgets.reduce(
                        (sum, b) => sum + (toNumberAmount(b.plannedIncomeAmount) * b[ratioKey[bucket]]) / 100,
                        0
                    ),
                    currencyCode
                )
                : null,
        }));
        const unassignedExpense = toNumberAmount(byBucket.find((r) => r.bucket === null)?._sum.amount);

        return {
            ...choice,
            current: now,
            previous: before,
            change: {
                income: percentChange(now.income, before.income),
                expense: percentChange(now.expense, before.expense),
                net: percentChange(now.net, before.net),
            },
            savingsRate: earned > 0 ? Math.round(((now.net + savings.net) / earned) * 1000) / 10 : null,
            trend: trendRanges.map((range, i) => ({
                month: toMonthKey(range.start),
                income: trend[i]!.income,
                expense: trend[i]!.expense,
            })),
            categories,
            buckets,
            unassignedExpense,
            plannedIncome,
        };
    }

    private static async habits(userId: string, elapsed: Range): Promise<ReportHabitsDto> {
        const rows = await Repo.findActiveHabitsWithLogs(userId, elapsed.start, elapsed.end);
        const activeDates = new Set<string>();
        let doneTotal = 0;
        let expectedTotal = 0;

        const habits = rows.map((habit) => {
            // Only count the days the habit existed inside the period.
            const from = maxDate(elapsed.start, habit.startDate);
            const to = habit.endDate ? minDate(elapsed.end, addDays(habit.endDate, 1)) : elapsed.end;
            const days = daysBetween(from, to);
            const expected =
                days === 0
                    ? 0
                    : habit.frequency === "DAILY"
                        ? days
                        : Math.max(1, Math.round((habit.targetCount * days) / 7));
            const done = habit.logs.length;
            habit.logs.forEach((log) => activeDates.add(toDateKey(log.date)));
            doneTotal += Math.min(done, expected);
            expectedTotal += expected;
            return {
                id: habit.id,
                name: habit.name,
                done,
                expected,
                rate: expected > 0 ? Math.min(100, Math.round((done / expected) * 100)) : 0,
            };
        });

        return {
            activeHabits: rows.length,
            days: daysBetween(elapsed.start, elapsed.end),
            activeDays: activeDates.size,
            rate: expectedTotal > 0 ? Math.round((doneTotal / expectedTotal) * 100) : 0,
            top: habits.sort((a, b) => b.rate - a.rate).slice(0, REPORT_TOP_ITEMS),
        };
    }

    private static async goals(userId: string, moments: Range): Promise<ReportGoalsDto> {
        const [byStatus, average, completedInPeriod, open] = await Promise.all([
            Repo.countGoalsByStatus(userId),
            Repo.averageGoalProgress(userId),
            Repo.countGoalsCompletedBetween(userId, moments.start, moments.end),
            Repo.findOpenGoals(userId, REPORT_TOP_ITEMS),
        ]);
        const counts = Object.fromEntries(
            GOAL_STATUSES.map((status) => [status, byStatus.find((r) => r.status === status)?._count._all ?? 0])
        ) as Record<GoalStatus, number>;

        return {
            total: Object.values(counts).reduce((sum, n) => sum + n, 0),
            byStatus: counts,
            averageProgress: Math.round(average._avg.progress ?? 0),
            completedInPeriod,
            active: open.map((goal) => ({
                id: goal.id,
                title: goal.title,
                status: goal.status,
                progress: goal.progress,
                targetDate: goal.targetDate ? toDateKey(goal.targetDate) : null,
            })),
        };
    }

    private static async mood(userId: string, current: Range): Promise<ReportMoodDto> {
        const rows = await Repo.countMoods(userId, current.start, current.end);
        const sorted = rows
            .map((r) => ({ mood: r.mood, count: r._count._all }))
            .sort((a, b) => b.count - a.count);
        return {
            entries: sorted.reduce((sum, r) => sum + r.count, 0),
            top: sorted.slice(0, REPORT_TOP_MOODS),
        };
    }

    private static async journal(userId: string, current: Range, today: Date): Promise<ReportJournalDto> {
        const [entries, dates] = await Promise.all([
            Repo.countJournals(userId, current.start, current.end),
            Repo.findJournalDatesSince(userId, addDays(today, -STREAK_LOOKBACK_DAYS)),
        ]);
        const written = new Set(dates.map((d) => toDateKey(d.date)));
        // A streak is still alive if the last entry was yesterday.
        let day = written.has(toDateKey(today)) ? today : addDays(today, -1);
        let streak = 0;
        while (written.has(toDateKey(day))) {
            streak += 1;
            day = addDays(day, -1);
        }
        return { entries, streak };
    }

    private static async songs(userId: string): Promise<ReportSongsDto> {
        const rows = await Repo.countSongsByStatus(userId);
        const byStatus = Object.fromEntries(
            SONG_STATUSES.map((status) => [status, rows.find((r) => r.status === status)?._count._all ?? 0])
        ) as Record<SongStatus, number>;
        return { total: Object.values(byStatus).reduce((sum, n) => sum + n, 0), byStatus };
    }

    private static async learning(userId: string, current: Range): Promise<ReportLearningDto> {
        const [totals, byTopic] = await Promise.all([
            Repo.sumLearning(userId, current.start, current.end),
            Repo.sumLearningByTopic(userId, current.start, current.end),
        ]);
        return {
            sessions: totals._count._all,
            totalMinutes: totals._sum.durationMinutes ?? 0,
            byTopic: byTopic
                .map((r) => ({ topic: r.topic, minutes: r._sum.durationMinutes ?? 0 }))
                .filter((r) => r.minutes > 0)
                .sort((a, b) => b.minutes - a.minutes)
                .slice(0, REPORT_TOP_ITEMS),
        };
    }
}
