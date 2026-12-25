import { prisma } from "@/server/config/config.db";
import { DEFAULT_CURRENCY_CODE } from "@workspace/shared/schema/finance";

// Read-only aggregates for the reports page. Every query is scoped to one user.
// Finance totals by type and by bucket come from FinanceOverviewRepository.

export class ReportsRepository {
    static sumExpenseByCategory(userId: string, start: Date, end: Date) {
        return prisma.transaction.groupBy({
            by: ["categoryId"],
            where: { userId, type: "EXPENSE", transactionAt: { gte: start, lt: end } },
            _sum: { amount: true },
        });
    }

    static findCategories(userId: string, ids: string[]) {
        if (ids.length === 0) return Promise.resolve([]);
        return prisma.category.findMany({
            where: { userId, id: { in: ids } },
            select: { id: true, name: true, color: true },
        });
    }

    /** Monthly budgets (in the default currency) for a list of (month, year) pairs. */
    static findBudgets(userId: string, months: { month: number; year: number }[]) {
        return prisma.monthlyBudget.findMany({
            where: { userId, currencyCode: DEFAULT_CURRENCY_CODE, OR: months.map(({ month, year }) => ({ month, year })) },
            select: {
                month: true,
                year: true,
                plannedIncomeAmount: true,
                needsRatio: true,
                wantsRatio: true,
                savingsRatio: true,
            },
        });
    }

    /** Active habits with their completed check-ins in [start, end). */
    static findActiveHabitsWithLogs(userId: string, start: Date, end: Date) {
        return prisma.habit.findMany({
            where: { userId, isActive: true },
            orderBy: { createdAt: "asc" },
            select: {
                id: true,
                name: true,
                frequency: true,
                targetCount: true,
                startDate: true,
                endDate: true,
                logs: {
                    where: { completed: true, date: { gte: start, lt: end } },
                    select: { date: true },
                },
            },
        });
    }

    static countGoalsByStatus(userId: string) {
        return prisma.goal.groupBy({ by: ["status"], where: { userId }, _count: { _all: true } });
    }

    /** Average progress of goals that are not cancelled. */
    static averageGoalProgress(userId: string) {
        return prisma.goal.aggregate({
            where: { userId, status: { not: "CANCELLED" } },
            _avg: { progress: true },
        });
    }

    static countGoalsCompletedBetween(userId: string, start: Date, end: Date) {
        return prisma.goal.count({
            where: { userId, status: "COMPLETED", completedAt: { gte: start, lt: end } },
        });
    }

    /** Goals still open, nearest deadline first. */
    static findOpenGoals(userId: string, take: number) {
        return prisma.goal.findMany({
            where: { userId, status: { in: ["IN_PROGRESS", "NOT_STARTED"] } },
            orderBy: [{ targetDate: { sort: "asc", nulls: "last" } }, { progress: "desc" }],
            take,
            select: { id: true, title: true, status: true, progress: true, targetDate: true },
        });
    }

    static countMoods(userId: string, start: Date, end: Date) {
        return prisma.dailyMood.groupBy({
            by: ["mood"],
            where: { userId, date: { gte: start, lt: end } },
            _count: { _all: true },
        });
    }

    static countJournals(userId: string, start: Date, end: Date) {
        return prisma.dailyJournal.count({ where: { userId, date: { gte: start, lt: end } } });
    }

    /** Journal dates on or after `since`, newest first (for the streak). */
    static findJournalDatesSince(userId: string, since: Date) {
        return prisma.dailyJournal.findMany({
            where: { userId, date: { gte: since } },
            orderBy: { date: "desc" },
            select: { date: true },
        });
    }

    static countSongsByStatus(userId: string) {
        return prisma.song.groupBy({ by: ["status"], where: { userId }, _count: { _all: true } });
    }

    static sumLearning(userId: string, start: Date, end: Date) {
        return prisma.learningRecord.aggregate({
            where: { userId, learnedAt: { gte: start, lt: end } },
            _sum: { durationMinutes: true },
            _count: { _all: true },
        });
    }

    static sumLearningByTopic(userId: string, start: Date, end: Date) {
        return prisma.learningRecord.groupBy({
            by: ["topic"],
            where: { userId, learnedAt: { gte: start, lt: end } },
            _sum: { durationMinutes: true },
        });
    }
}
