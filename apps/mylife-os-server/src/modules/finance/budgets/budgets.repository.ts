import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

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

export class FinanceBudgetsRepository {
    static findByPeriod(userId: string, month: number, year: number) {
        return prisma.monthlyBudget.findUnique({
            where: { userId_month_year: { userId, month, year } },
            select: BUDGET_SELECT,
        });
    }

    static findById(userId: string, id: string) {
        return prisma.monthlyBudget.findFirst({ where: { id, userId }, select: { id: true } });
    }

    static upsert(userId: string, month: number, year: number, data: {
        plannedIncomeAmount: bigint;
        needsRatio: number;
        wantsRatio: number;
        savingsRatio: number;
    }) {
        return prisma.monthlyBudget.upsert({
            where: { userId_month_year: { userId, month, year } },
            create: { userId, month, year, ...data },
            update: data,
            select: { id: true },
        });
    }

    /** Income/expense totals for the month. */
    static sumByType(userId: string, start: Date, end: Date) {
        return prisma.transaction.groupBy({
            by: ["type"],
            where: { userId, transactionAt: { gte: start, lt: end } },
            _sum: { amount: true },
        });
    }

    /** Expense per bucket for the month (bucket null = not assigned). */
    static sumExpenseByBucket(userId: string, start: Date, end: Date) {
        return prisma.transaction.groupBy({
            by: ["bucket"],
            where: { userId, type: "EXPENSE", transactionAt: { gte: start, lt: end } },
            _sum: { amount: true },
        });
    }

    /** Expense per category for the month. */
    static sumExpenseByCategory(userId: string, start: Date, end: Date) {
        return prisma.transaction.groupBy({
            by: ["categoryId"],
            where: { userId, type: "EXPENSE", transactionAt: { gte: start, lt: end } },
            _sum: { amount: true },
        });
    }

    static upsertCategoryBudget(monthlyBudgetId: string, categoryId: string, plannedAmount: bigint) {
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

    static deleteCategoryBudget(id: string) {
        return prisma.categoryBudget.delete({ where: { id }, select: { id: true } });
    }
}
