import type { BudgetBucket } from "@/server/generated/client";
import {
    DASHBOARD_ACTIVITY_ITEMS,
    DASHBOARD_HEATMAP_DAYS,
    DASHBOARD_RECENT_TRANSACTIONS,
    DASHBOARD_TOP_CATEGORIES,
    DASHBOARD_UPCOMING_DAYS,
    DASHBOARD_UPCOMING_ITEMS,
    type ZodValidationDashboardSummary,
} from "@workspace/shared/schema/dashboard";
import { FinanceAccountsServices, toAccountTotals } from "../finance/accounts/accounts.services";
import { FinanceBudgetsRepository } from "../finance/budgets/budgets.repository";
import { dateOnlyToDate, sumAmounts, toCategoryColorToken, toNumberAmount } from "../finance/finance.utils";
import { ReportsRepository } from "../reports/reports.repository";
import { addDays, daysBetween, monthStart, percentChange, toDateKey, toMonthKey } from "../reports/reports.utils";
import { DashboardRepository as Repo } from "./dashboard.repository";
import type {
    DashboardActivitiesDto,
    DashboardBalanceDto,
    DashboardBucketDto,
    DashboardCashFlowDto,
    DashboardCategoryDto,
    DashboardHabitsDto,
    DashboardHeatmapDayDto,
    DashboardRangeDto,
    DashboardSummaryDto,
    DashboardTotalsDto,
    DashboardTransactionDto,
    DashboardUpcomingDto,
} from "./dashboard.type";
import type { DashboardActor } from "./dashboard.utils";

const BUCKETS: BudgetBucket[] = ["NEEDS", "WANTS", "SAVINGS"];
const RATIO_KEY = { NEEDS: "needsRatio", WANTS: "wantsRatio", SAVINGS: "savingsRatio" } as const;
/** Periods longer than this are charted per month instead of per day. */
const DAILY_CHART_MAX_DAYS = 62;
/** How far back the habit streak looks. */
const STREAK_LOOKBACK_DAYS = 365;
const MINUTE_MS = 60_000;

/** [start, end) in UTC days; dates in the API are inclusive "YYYY-MM-DD". */
interface Range {
    start: Date;
    end: Date;
}

const toRangeDto = ({ start, end }: Range): DashboardRangeDto => ({
    start: toDateKey(start),
    end: toDateKey(addDays(end, -1)),
    days: daysBetween(start, end),
});

/** The (month, year) pairs a range touches. */
const monthsIn = ({ start, end }: Range) => {
    const months: { month: number; year: number }[] = [];
    for (
        let d = monthStart(start.getUTCFullYear(), start.getUTCMonth() + 1);
        d < end;
        d = monthStart(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)
    ) {
        months.push({ month: d.getUTCMonth() + 1, year: d.getUTCFullYear() });
    }
    return months;
};

async function totalsFor(userId: string, currencyCode: string, { start, end }: Range): Promise<DashboardTotalsDto> {
    const rows = await FinanceBudgetsRepository.sumByType(userId, currencyCode, start, end);
    const income = toNumberAmount(rows.find((r) => r.type === "INCOME")?._sum.amount);
    const expense = toNumberAmount(rows.find((r) => r.type === "EXPENSE")?._sum.amount);
    return { income, expense, net: sumAmounts([income, -expense]) };
}

export class DashboardServices {
    /** Everything the dashboard shows for the chosen period (start and end dates included). */
    static async summary(actor: DashboardActor, input: ZodValidationDashboardSummary): Promise<DashboardSummaryDto> {
        const { userId } = actor;
        const now = new Date();
        const current: Range = { start: dateOnlyToDate(input.startDate), end: addDays(dateOnlyToDate(input.endDate), 1) };
        const length = daysBetween(current.start, current.end);
        const previous: Range = { start: addDays(current.start, -length), end: current.start };
        const offsetMs = input.timezoneOffset * MINUTE_MS;
        // The user's calendar "today" (their timezone), as a UTC date.
        const today = dateOnlyToDate(toDateKey(new Date(now.getTime() - offsetMs)));

        const choice = await FinanceAccountsServices.chooseCurrency(userId, input.currencyCode);
        const { currencyCode } = choice;

        const [user, balance, totals, previousTotals, buckets, cashFlow, categories, activities, habits, upcoming, recent] =
            await Promise.all([
                Repo.findUserName(userId),
                this.balance(userId),
                totalsFor(userId, currencyCode, current),
                totalsFor(userId, currencyCode, previous),
                this.buckets(userId, currencyCode, current),
                this.cashFlow(userId, currencyCode, current),
                this.categories(userId, currencyCode, current),
                this.activities(userId, input.endDate, offsetMs),
                this.habits(userId, dateOnlyToDate(input.endDate)),
                this.upcoming(userId, today, offsetMs),
                this.recentTransactions(userId, current),
            ]);

        return {
            ...choice,
            range: toRangeDto(current),
            previousRange: toRangeDto(previous),
            generatedAt: now.toISOString(),
            user,
            balance,
            totals,
            previousTotals,
            netChange: percentChange(totals.net, previousTotals.net),
            buckets,
            cashFlow,
            categories,
            activities,
            habits,
            upcoming,
            recentTransactions: recent,
        };
    }

    /** Balance of every active account right now (opening balance + all movements). */
    private static async balance(userId: string): Promise<DashboardBalanceDto> {
        const [accounts, movement] = await Promise.all([
            Repo.findActiveAccounts(userId),
            FinanceAccountsServices.computeMovements(userId),
        ]);
        return {
            totals: toAccountTotals(
                accounts.map((a) => ({
                    currencyCode: a.currencyCode,
                    balance: sumAmounts([toNumberAmount(a.openingBalance), movement.get(a.id) ?? 0]),
                }))
            ),
            accountCount: accounts.length,
        };
    }

    /** Needs / wants / savings spending in the period vs the monthly budget plan. */
    private static async buckets(userId: string, currencyCode: string, current: Range): Promise<DashboardBucketDto[]> {
        const [byBucket, budgets] = await Promise.all([
            FinanceBudgetsRepository.sumExpenseByBucket(userId, currencyCode, current.start, current.end),
            ReportsRepository.findBudgets(userId, currencyCode, monthsIn(current)),
        ]);
        const amounts = BUCKETS.map((bucket) => toNumberAmount(byBucket.find((r) => r.bucket === bucket)?._sum.amount));
        const total = amounts.reduce((sum, n) => sum + n, 0);
        return BUCKETS.map((bucket, i) => ({
            bucket,
            amount: amounts[i]!,
            percent: total > 0 ? Math.round((amounts[i]! / total) * 100) : 0,
            plannedPercent:
                budgets.length > 0
                    ? Math.round(budgets.reduce((sum, b) => sum + b[RATIO_KEY[bucket]], 0) / budgets.length)
                    : null,
        }));
    }

    /** Income and expenses per day (or per month for long periods). Every slot is present, empty ones as 0. */
    private static async cashFlow(userId: string, currencyCode: string, current: Range): Promise<DashboardCashFlowDto> {
        const rows = await Repo.findTransactionFlow(userId, currencyCode, current.start, current.end);
        const granularity = daysBetween(current.start, current.end) > DAILY_CHART_MAX_DAYS ? "month" : "day";
        const keyOf = granularity === "day" ? toDateKey : toMonthKey;

        const slots = new Map<string, { income: number; expense: number }>();
        if (granularity === "day") {
            for (let d = current.start; d < current.end; d = addDays(d, 1)) slots.set(toDateKey(d), { income: 0, expense: 0 });
        } else {
            for (const { year, month } of monthsIn(current)) {
                slots.set(toMonthKey(monthStart(year, month)), { income: 0, expense: 0 });
            }
        }
        for (const row of rows) {
            const slot = slots.get(keyOf(row.transactionAt));
            if (!slot) continue;
            const side = row.type === "INCOME" ? "income" : "expense";
            slot[side] = sumAmounts([slot[side], toNumberAmount(row.amount)]);
        }
        return { granularity, points: Array.from(slots, ([key, value]) => ({ key, ...value })) };
    }

    /** Largest spending categories; the rest is folded into one "Other" row. */
    private static async categories(userId: string, currencyCode: string, current: Range): Promise<DashboardCategoryDto[]> {
        const rows = await FinanceBudgetsRepository.sumExpenseByCategory(userId, currencyCode, current.start, current.end);
        const ranked = rows
            .map((r) => ({ id: r.categoryId, amount: toNumberAmount(r._sum.amount) }))
            .filter((r) => r.amount > 0)
            .sort((a, b) => b.amount - a.amount);
        const shown = ranked.slice(0, DASHBOARD_TOP_CATEGORIES);
        const rest = sumAmounts(ranked.slice(DASHBOARD_TOP_CATEGORIES).map((r) => r.amount));
        const names = await ReportsRepository.findCategories(
            userId,
            shown.map((r) => r.id).filter((id): id is string => id !== null)
        );
        const byId = new Map(names.map((c) => [c.id, c]));
        const result: DashboardCategoryDto[] = shown.map((r) => {
            const category = r.id ? byId.get(r.id) : undefined;
            return {
                id: r.id,
                name: category?.name ?? null,
                color: toCategoryColorToken(category?.color),
                amount: r.amount,
                isOther: false,
            };
        });
        if (rest > 0) result.push({ id: null, name: null, color: null, amount: rest, isOther: true });
        return result;
    }

    /** Activities on the period's end date, in the user's timezone. */
    private static async activities(userId: string, date: string, offsetMs: number): Promise<DashboardActivitiesDto> {
        const dayStart = new Date(dateOnlyToDate(date).getTime() + offsetMs);
        const [rows, total] = await Repo.findActivities(userId, dayStart, addDays(dayStart, 1), DASHBOARD_ACTIVITY_ITEMS);
        return {
            date,
            total,
            items: rows.map((row) => ({
                id: row.id,
                title: row.title,
                startAt: row.startAt.toISOString(),
                endAt: row.endAt ? row.endAt.toISOString() : null,
                isAllDay: row.isAllDay,
                isCompleted: row.isCompleted,
                categoryName: row.category?.name ?? null,
            })),
        };
    }

    /** Habit streak and a 5-week heatmap, both ending on the period's end date. */
    private static async habits(userId: string, endDay: Date): Promise<DashboardHabitsDto> {
        const [activeHabits, logs] = await Promise.all([
            Repo.countActiveHabits(userId, endDay),
            Repo.findHabitLogs(userId, addDays(endDay, -(STREAK_LOOKBACK_DAYS - 1)), addDays(endDay, 1)),
        ]);
        const doneByDay = new Map<string, Set<string>>();
        for (const log of logs) {
            const key = toDateKey(log.date);
            const set = doneByDay.get(key) ?? new Set<string>();
            set.add(log.habitId);
            doneByDay.set(key, set);
        }
        const doneOn = (day: Date) => doneByDay.get(toDateKey(day))?.size ?? 0;

        let streak = 0;
        for (let day = endDay; streak < STREAK_LOOKBACK_DAYS && doneOn(day) > 0; day = addDays(day, -1)) streak += 1;

        const heatmap: DashboardHeatmapDayDto[] = Array.from({ length: DASHBOARD_HEATMAP_DAYS }, (_, i) => {
            const day = addDays(endDay, i - (DASHBOARD_HEATMAP_DAYS - 1));
            const done = doneOn(day);
            const ratio = activeHabits > 0 ? done / activeHabits : done > 0 ? 1 : 0;
            const level = done === 0 ? 0 : ratio < 1 / 3 ? 1 : ratio < 2 / 3 ? 2 : 3;
            return { date: toDateKey(day), level };
        });

        return { activeHabits, doneOnEndDate: doneOn(endDay), streak, heatmap };
    }

    /**
     * Debts and recurring payments due in the next DASHBOARD_UPCOMING_DAYS days, from the user's today.
     * Recurring payments that are overdue come first: they wait until they are recorded or skipped.
     */
    private static async upcoming(userId: string, today: Date, offsetMs: number): Promise<DashboardUpcomingDto[]> {
        const until = addDays(today, DASHBOARD_UPCOMING_DAYS);
        const [{ debts, paid }, recurring] = await Promise.all([
            Repo.findDebtsDue(userId, today, until, DASHBOARD_UPCOMING_ITEMS),
            Repo.findRecurringDue(userId, new Date(until.getTime() + offsetMs)),
        ]);
        const paidById = new Map(paid.map((p) => [p.debtId, toNumberAmount(p._sum.amount)]));

        const items: DashboardUpcomingDto[] = [
            ...debts.map((d) => ({
                kind: "debt" as const,
                id: d.id,
                title: d.title?.trim() || d.personName,
                direction: d.direction,
                dueDate: toDateKey(d.dueDate!),
                amount: Math.max(0, sumAmounts([toNumberAmount(d.principalAmount), -(paidById.get(d.id) ?? 0)])),
                currencyCode: d.currencyCode,
            })),
            // The due date is a calendar day stored at 12:00 UTC, so it is not moved to the user's timezone.
            ...recurring
                .filter((r) => !r.endDate || toDateKey(r.nextDueAt) <= toDateKey(r.endDate))
                .map((r) => ({
                    kind: "recurring" as const,
                    id: r.id,
                    title: r.title,
                    type: r.type,
                    interval: r.interval,
                    dueDate: toDateKey(r.nextDueAt),
                    isOverdue: toDateKey(r.nextDueAt) < toDateKey(today),
                    amount: toNumberAmount(r.amount),
                    currencyCode: r.currencyCode,
                })),
        ];
        return items.sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, DASHBOARD_UPCOMING_ITEMS);
    }

    private static async recentTransactions(userId: string, current: Range): Promise<DashboardTransactionDto[]> {
        const rows = await Repo.findRecentTransactions(userId, current.start, current.end, DASHBOARD_RECENT_TRANSACTIONS);
        return rows.map((row) => ({
            id: row.id,
            type: row.type,
            amount: toNumberAmount(row.amount),
            note: row.note,
            date: toDateKey(row.transactionAt),
            categoryName: row.category?.name ?? null,
            categoryColor: toCategoryColorToken(row.category?.color),
            accountName: row.account.name,
            currencyCode: row.account.currencyCode,
        }));
    }
}
