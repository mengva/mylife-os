import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import type { DecimalAmount } from "../finance.utils";

const BUDGET_SELECT = {
    id: true,
    plannedIncomeAmount: true,
    needsRatio: true,
    wantsRatio: true,
    savingsRatio: true,
    categoryBudgets: {
        select: {
            id: true,
            categoryId: true,
            plannedAmount: true,
            category: { select: { name: true, icon: true, color: true, bucket: true } },
        },
        orderBy: { category: { name: "asc" } },
    },
} satisfies Prisma.MonthlyBudgetSelect;

export type BudgetRow = Prisma.MonthlyBudgetGetPayload<{ select: typeof BUDGET_SELECT }>;

/** One month in one currency: a month has a budget per currency, and they never mix. */
export interface BudgetPeriodKey {
    month: number;
    year: number;
    currencyCode: string;
}

const periodKey = (userId: string, { month, year, currencyCode }: BudgetPeriodKey) => ({
    userId_month_year_currencyCode: { userId, month, year, currencyCode },
});

/** Transactions of [start, end) in accounts of one currency. */
const inCurrency = (userId: string, currencyCode: string, start: Date, end: Date) => ({
    userId,
    account: { currencyCode },
    transactionAt: { gte: start, lt: end },
});

export class FinanceBudgetsRepository {
    static findByPeriod(userId: string, period: BudgetPeriodKey) {
        return prisma.monthlyBudget.findUnique({
            where: periodKey(userId, period),
            select: BUDGET_SELECT,
        });
    }

    static findById(userId: string, id: string) {
        return prisma.monthlyBudget.findFirst({ where: { id, userId }, select: { id: true, currencyCode: true } });
    }

    static upsert(userId: string, period: BudgetPeriodKey, data: {
        plannedIncomeAmount: DecimalAmount;
        needsRatio: number;
        wantsRatio: number;
        savingsRatio: number;
    }) {
        return prisma.monthlyBudget.upsert({
            where: periodKey(userId, period),
            create: { userId, month: period.month, year: period.year, currencyCode: period.currencyCode, ...data },
            update: data,
            select: { id: true },
        });
    }

    // ----- sums of [start, end) in one currency, also used by the overview, the dashboard and the reports -----

    /** Income/expense totals. */
    static sumByType(userId: string, currencyCode: string, start: Date, end: Date) {
        return prisma.transaction.groupBy({
            by: ["type"],
            where: inCurrency(userId, currencyCode, start, end),
            _sum: { amount: true },
        });
    }

    /** Money moved to savings goals (EXPENSE) and taken back out of them (INCOME). */
    static sumSavingsByType(userId: string, currencyCode: string, start: Date, end: Date) {
        return prisma.transaction.groupBy({
            by: ["type"],
            where: { ...inCurrency(userId, currencyCode, start, end), savingsContribution: { isNot: null } },
            _sum: { amount: true },
        });
    }

    /** Expense per bucket (bucket null = not assigned). */
    static sumExpenseByBucket(userId: string, currencyCode: string, start: Date, end: Date) {
        return prisma.transaction.groupBy({
            by: ["bucket"],
            where: { ...inCurrency(userId, currencyCode, start, end), type: "EXPENSE" },
            _sum: { amount: true },
        });
    }

    /** Expense per category (category null = uncategorised). */
    static sumExpenseByCategory(userId: string, currencyCode: string, start: Date, end: Date) {
        return prisma.transaction.groupBy({
            by: ["categoryId"],
            where: { ...inCurrency(userId, currencyCode, start, end), type: "EXPENSE" },
            _sum: { amount: true },
        });
    }

    static upsertCategoryBudget(monthlyBudgetId: string, categoryId: string, plannedAmount: DecimalAmount) {
        return prisma.categoryBudget.upsert({
            where: { monthlyBudgetId_categoryId: { monthlyBudgetId, categoryId } },
            create: { monthlyBudgetId, categoryId, plannedAmount },
            update: { plannedAmount },
            select: { id: true },
        });
    }

    static findCategoryBudget(userId: string, id: string) {
        return prisma.categoryBudget.findFirst({
            where: { id, monthlyBudget: { userId } },
            select: { id: true },
        });
    }
}
