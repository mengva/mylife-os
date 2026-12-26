import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

const HABIT_SELECT = {
    id: true,
    name: true,
    description: true,
    icon: true,
    frequency: true,
    targetCount: true,
    isActive: true,
    startDate: true,
    endDate: true,
} satisfies Prisma.HabitSelect;

export type HabitRow = Prisma.HabitGetPayload<{ select: typeof HABIT_SELECT }>;

export class HabitsRepository {
    /** Every habit of the user with its completed check-ins on or after `since`. */
    static findWithLogsSince(userId: string, since: Date) {
        return prisma.habit.findMany({
            where: { userId },
            orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
            select: {
                ...HABIT_SELECT,
                logs: { where: { completed: true, date: { gte: since } }, select: { date: true } },
            },
        });
    }

    static findById(userId: string, id: string) {
        return prisma.habit.findFirst({ where: { id, userId }, select: HABIT_SELECT });
    }

    static create(data: Prisma.HabitUncheckedCreateInput) {
        return prisma.habit.create({ data, select: HABIT_SELECT });
    }

    /**
     * Changes the caller's habit. The start date may only move to a later day when no ticked day
     * would fall before it. One statement, so a tick saved at the same time cannot slip in between.
     */
    static update(
        userId: string,
        id: string,
        data: Pick<Prisma.HabitUncheckedUpdateManyInput, "name" | "icon" | "frequency" | "targetCount"> & { startDate: Date }
    ) {
        const { startDate } = data;
        return prisma.habit.updateMany({
            where: {
                id,
                userId,
                OR: [
                    { startDate: { gte: startDate } },
                    { logs: { none: { completed: true, date: { lt: startDate } } } },
                ],
            },
            data,
        });
    }

    static setActive(userId: string, id: string, isActive: boolean) {
        return prisma.habit.updateMany({ where: { id, userId }, data: { isActive } });
    }

    /** Logs are removed by the cascade. */

    static upsertLog(habitId: string, date: Date) {
        return prisma.habitLog.upsert({
            where: { habitId_date: { habitId, date } },
            create: { habitId, date, completed: true, count: 1 },
            update: { completed: true },
        });
    }

    static deleteLog(habitId: string, date: Date) {
        return prisma.habitLog.deleteMany({ where: { habitId, date } });
    }
}
