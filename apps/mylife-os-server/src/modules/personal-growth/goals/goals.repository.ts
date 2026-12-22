import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import type { GoalStatusValue } from "@/server/packages/schema/personal-growth";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const GOAL_SELECT = {
    id: true,
    title: true,
    description: true,
    status: true,
    startDate: true,
    targetDate: true,
    completedAt: true,
    progress: true,
    createdAt: true,
    updatedAt: true,
} satisfies Prisma.GoalSelect;

export type GoalRow = Prisma.GoalGetPayload<{ select: typeof GOAL_SELECT }>;

const LOG_SELECT = {
    id: true,
    previousProgress: true,
    progress: true,
    status: true,
    note: true,
    createdAt: true,
} satisfies Prisma.GoalProgressLogSelect;

export type GoalProgressLogRow = Prisma.GoalProgressLogGetPayload<{ select: typeof LOG_SELECT }>;

/** Progress history shown in the goal detail. */
const LOG_LIMIT = 50;

export class GoalsRepository {
    static findMany(userId: string, filter: { status?: GoalStatusValue; search?: string }) {
        const search = filter.search?.trim();
        return prisma.goal.findMany({
            where: {
                userId,
                ...(filter.status ? { status: filter.status } : {}),
                ...(search
                    ? {
                        OR: [
                            { title: { contains: search, mode: "insensitive" } },
                            { description: { contains: search, mode: "insensitive" } },
                        ],
                    }
                    : {}),
            },
            orderBy: [{ updatedAt: "desc" }],
            select: GOAL_SELECT,
        });
    }

    static findById(userId: string, id: string, db: DbClient = prisma) {
        return db.goal.findFirst({ where: { id, userId }, select: GOAL_SELECT });
    }

    static findDetail(userId: string, id: string) {
        return prisma.goal.findFirst({
            where: { id, userId },
            select: {
                ...GOAL_SELECT,
                progressLogs: { orderBy: { createdAt: "desc" }, take: LOG_LIMIT, select: LOG_SELECT },
            },
        });
    }

    static create(data: Prisma.GoalUncheckedCreateInput, db: DbClient = prisma) {
        return db.goal.create({ data, select: GOAL_SELECT });
    }

    static update(id: string, data: Prisma.GoalUncheckedUpdateInput, db: DbClient = prisma) {
        return db.goal.update({ where: { id }, data, select: GOAL_SELECT });
    }

    static createLog(data: Prisma.GoalProgressLogUncheckedCreateInput, db: DbClient = prisma) {
        return db.goalProgressLog.create({ data, select: LOG_SELECT });
    }

    /** Deletes only when the goal belongs to the user. Logs are removed by the cascade. */
    static delete(userId: string, id: string) {
        return prisma.goal.deleteMany({ where: { id, userId } });
    }

    static transaction<T>(handler: (db: Prisma.TransactionClient) => Promise<T>) {
        return prisma.$transaction(handler);
    }
}
