import { prisma } from "@/server/config/config.db";

export class FinanceOverviewRepository {
    static sumByType(userId: string, start: Date, end: Date) {
        return prisma.transaction.groupBy({
            by: ["type"],
            where: { userId, transactionAt: { gte: start, lt: end } },
            _sum: { amount: true },
        });
    }

    static sumExpenseByBucket(userId: string, start: Date, end: Date) {
        return prisma.transaction.groupBy({
            by: ["bucket"],
            where: { userId, type: "EXPENSE", transactionAt: { gte: start, lt: end } },
            _sum: { amount: true },
        });
    }

    static findBudget(userId: string, month: number, year: number) {
        return prisma.monthlyBudget.findUnique({
            where: { userId_month_year: { userId, month, year } },
            select: { plannedIncomeAmount: true },
        });
    }
}
