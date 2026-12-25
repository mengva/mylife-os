import { prisma } from "@/server/config/config.db";

// Read-only queries for the dashboard. Every query is scoped to one user.
// Totals by type / bucket / category come from FinanceBudgetsRepository; category names and
// budgets from ReportsRepository; balances from FinanceAccountsServices.

export class DashboardRepository {
    static findUserName(userId: string) {
        return prisma.user.findUnique({
            where: { id: userId },
            select: { firstName: true, englishFirstName: true },
        });
    }

    static findActiveAccounts(userId: string) {
        return prisma.financeAccount.findMany({
            where: { userId, isActive: true },
            select: { id: true, currencyCode: true, openingBalance: true },
        });
    }

    /** Type, amount and time of every transaction in [start, end) in one currency (for the cash-flow chart). */
    static findTransactionFlow(userId: string, currencyCode: string, start: Date, end: Date) {
        return prisma.transaction.findMany({
            where: { userId, account: { currencyCode }, transactionAt: { gte: start, lt: end } },
            select: { type: true, amount: true, transactionAt: true },
        });
    }

    static findRecentTransactions(userId: string, start: Date, end: Date, take: number) {
        return prisma.transaction.findMany({
            where: { userId, transactionAt: { gte: start, lt: end } },
            orderBy: [{ transactionAt: "desc" }, { createdAt: "desc" }],
            take,
            select: {
                id: true,
                type: true,
                amount: true,
                note: true,
                transactionAt: true,
                category: { select: { name: true, color: true } },
                account: { select: { name: true, currencyCode: true } },
            },
        });
    }

    /** Activities that start in [start, end), earliest first, plus the total count. */
    static findActivities(userId: string, start: Date, end: Date, take: number) {
        const where = { userId, startAt: { gte: start, lt: end } };
        return prisma.$transaction([
            prisma.activity.findMany({
                where,
                orderBy: [{ isAllDay: "desc" }, { startAt: "asc" }],
                take,
                select: {
                    id: true,
                    title: true,
                    startAt: true,
                    endAt: true,
                    isAllDay: true,
                    isCompleted: true,
                    category: { select: { name: true } },
                },
            }),
            prisma.activity.count({ where }),
        ]);
    }

    /** Active habits that had started by `onOrBefore`. */
    static countActiveHabits(userId: string, onOrBefore: Date) {
        return prisma.habit.count({
            where: {
                userId,
                isActive: true,
                startDate: { lte: onOrBefore },
                OR: [{ endDate: null }, { endDate: { gte: onOrBefore } }],
            },
        });
    }

    /** Completed check-ins of active habits in [start, end). */
    static findHabitLogs(userId: string, start: Date, end: Date) {
        return prisma.habitLog.findMany({
            where: { completed: true, date: { gte: start, lt: end }, habit: { userId, isActive: true } },
            select: { habitId: true, date: true },
        });
    }

    /** Active debts due in [start, end), soonest first, with the amount paid so far. */
    static async findDebtsDue(userId: string, start: Date, end: Date, take: number) {
        const debts = await prisma.debt.findMany({
            where: { userId, status: "ACTIVE", dueDate: { gte: start, lt: end } },
            orderBy: { dueDate: "asc" },
            take,
            select: {
                id: true,
                title: true,
                personName: true,
                direction: true,
                dueDate: true,
                principalAmount: true,
                currencyCode: true,
            },
        });
        if (debts.length === 0) return { debts, paid: [] };
        const paid = await prisma.debtPayment.groupBy({
            by: ["debtId"],
            where: { debtId: { in: debts.map((d) => d.id) } },
            _sum: { amount: true },
        });
        return { debts, paid };
    }

    /** Active recurring items due in [start, end), soonest first. */
    static findRecurringDue(userId: string, start: Date, end: Date, take: number) {
        return prisma.recurringExpense.findMany({
            where: {
                userId,
                isActive: true,
                nextDueAt: { gte: start, lt: end },
                OR: [{ endDate: null }, { endDate: { gte: start } }],
            },
            orderBy: { nextDueAt: "asc" },
            take,
            select: { id: true, title: true, type: true, interval: true, amount: true, currencyCode: true, nextDueAt: true },
        });
    }
}
