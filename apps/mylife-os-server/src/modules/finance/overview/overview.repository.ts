import { prisma } from "@/server/config/config.db";
import { DEFAULT_CURRENCY_CODE } from "@workspace/shared/schema/finance";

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
            where: { userId_month_year_currencyCode: { userId, month, year, currencyCode: DEFAULT_CURRENCY_CODE } },
            select: { plannedIncomeAmount: true },
        });
    }
}
