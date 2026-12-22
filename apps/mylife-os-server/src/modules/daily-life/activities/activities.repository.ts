import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const ACTIVITY_SELECT = {
    id: true,
    categoryId: true,
    title: true,
    description: true,
    location: true,
    startAt: true,
    endAt: true,
    isAllDay: true,
    isCompleted: true,
    createdAt: true,
    updatedAt: true,
} satisfies Prisma.ActivitySelect;

export type ActivityRow = Prisma.ActivityGetPayload<{ select: typeof ACTIVITY_SELECT }>;

export const ACTIVITY_CATEGORY_SELECT = {
    id: true,
    name: true,
    icon: true,
    color: true,
    sortOrder: true,
    isActive: true,
} satisfies Prisma.ActivityCategorySelect;

export type ActivityCategoryRow = Prisma.ActivityCategoryGetPayload<{ select: typeof ACTIVITY_CATEGORY_SELECT }>;

export class ActivitiesRepository {
    /** Activities of the user that start in [from, to). */
    static findInRange(userId: string, from: Date, to: Date) {
        return prisma.activity.findMany({
            where: { userId, startAt: { gte: from, lt: to } },
            orderBy: [{ startAt: "asc" }, { createdAt: "asc" }],
            select: ACTIVITY_SELECT,
        });
    }

    static findById(userId: string, id: string, db: DbClient = prisma) {
        return db.activity.findFirst({ where: { id, userId }, select: ACTIVITY_SELECT });
    }

    static create(data: Prisma.ActivityUncheckedCreateInput, db: DbClient = prisma) {
        return db.activity.create({ data, select: ACTIVITY_SELECT });
    }

    /** Updates only when the activity belongs to the user; returns null otherwise. */
    static async update(userId: string, id: string, data: Prisma.ActivityUncheckedUpdateManyInput, db: DbClient = prisma) {
        const { count } = await db.activity.updateMany({ where: { id, userId }, data });
        return count === 0 ? null : db.activity.findUnique({ where: { id }, select: ACTIVITY_SELECT });
    }

    /** Deletes only when the activity belongs to the user. */
    static delete(userId: string, id: string) {
        return prisma.activity.deleteMany({ where: { id, userId } });
    }

    // ---- Categories ----

    static findActiveCategories(userId: string) {
        return prisma.activityCategory.findMany({
            where: { userId, isActive: true },
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
            select: ACTIVITY_CATEGORY_SELECT,
        });
    }

    static findCategoryById(userId: string, id: string, db: DbClient = prisma) {
        return db.activityCategory.findFirst({ where: { id, userId }, select: { id: true } });
    }

    static countCategories(userId: string, db: DbClient = prisma) {
        return db.activityCategory.count({ where: { userId } });
    }

    static createCategory(data: Prisma.ActivityCategoryUncheckedCreateInput, db: DbClient = prisma) {
        return db.activityCategory.create({ data, select: ACTIVITY_CATEGORY_SELECT });
    }

    static transaction<T>(handler: (db: Prisma.TransactionClient) => Promise<T>) {
        return prisma.$transaction(handler);
    }
}
