import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

const GOAL_SELECT = {
    id: true,
    title: true,
    description: true,
    targetAmount: true,
    targetDate: true,
    isCompleted: true,
    createdAt: true,
} satisfies Prisma.SavingsGoalSelect;

export type SavingsGoalRow = Prisma.SavingsGoalGetPayload<{ select: typeof GOAL_SELECT }>;

const CONTRIBUTION_SELECT = {
    id: true,
    amount: true,
    note: true,
    contributedAt: true,
} satisfies Prisma.SavingsContributionSelect;

export class FinanceSavingsRepository {
    static findGoals(userId: string, includeCompleted: boolean) {
        return prisma.savingsGoal.findMany({
            where: { userId, ...(includeCompleted ? {} : { isCompleted: false }) },
            select: GOAL_SELECT,
            orderBy: [{ isCompleted: "asc" }, { targetDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
        });
    }

    static findGoal(userId: string, id: string, db: DbClient = prisma) {
        return db.savingsGoal.findFirst({ where: { id, userId }, select: GOAL_SELECT });
    }

    static findContributions(savingsGoalId: string) {
        return prisma.savingsContribution.findMany({
            where: { savingsGoalId },
            select: CONTRIBUTION_SELECT,
            orderBy: [{ contributedAt: "desc" }, { createdAt: "desc" }],
        });
    }

    /** Saved amount per goal of the user. */
    static sumByGoal(userId: string) {
        return prisma.savingsContribution.groupBy({
            by: ["savingsGoalId"],
            where: { savingsGoal: { userId } },
            _sum: { amount: true },
        });
    }

    static async sumForGoal(savingsGoalId: string, db: DbClient = prisma) {
        const result = await db.savingsContribution.aggregate({ where: { savingsGoalId }, _sum: { amount: true } });
        return result._sum.amount ?? BigInt(0);
    }

    static createGoal(data: Prisma.SavingsGoalUncheckedCreateInput) {
        return prisma.savingsGoal.create({ data, select: GOAL_SELECT });
    }

    static updateGoal(id: string, data: Prisma.SavingsGoalUncheckedUpdateInput, db: DbClient = prisma) {
        return db.savingsGoal.update({ where: { id }, data, select: GOAL_SELECT });
    }

    static deleteGoal(id: string) {
        return prisma.savingsGoal.delete({ where: { id }, select: { id: true } });
    }

    static createContribution(data: Prisma.SavingsContributionUncheckedCreateInput, db: DbClient = prisma) {
        return db.savingsContribution.create({ data, select: CONTRIBUTION_SELECT });
    }

    static findContribution(userId: string, id: string) {
        return prisma.savingsContribution.findFirst({
            where: { id, savingsGoal: { userId } },
            select: { id: true, savingsGoalId: true },
        });
    }

    static deleteContribution(id: string, db: DbClient = prisma) {
        return db.savingsContribution.delete({ where: { id }, select: { id: true } });
    }
}
