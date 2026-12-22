import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

const CATEGORY_SELECT = {
    id: true,
    name: true,
    type: true,
    bucket: true,
    icon: true,
    color: true,
    isActive: true,
    createdAt: true,
    _count: { select: { transactions: true } },
} satisfies Prisma.CategorySelect;

export type CategoryRow = Prisma.CategoryGetPayload<{ select: typeof CATEGORY_SELECT }>;

export class FinanceCategoriesRepository {
    static findMany(userId: string, where: Prisma.CategoryWhereInput) {
        return prisma.category.findMany({
            where: { ...where, userId },
            select: CATEGORY_SELECT,
            orderBy: [{ type: "asc" }, { isActive: "desc" }, { name: "asc" }],
        });
    }

    static findById(userId: string, id: string, db: DbClient = prisma) {
        return db.category.findFirst({ where: { id, userId }, select: CATEGORY_SELECT });
    }

    static findByNameAndType(userId: string, name: string, type: "INCOME" | "EXPENSE", excludeId?: string) {
        return prisma.category.findFirst({
            where: {
                userId,
                type,
                name: { equals: name, mode: "insensitive" },
                ...(excludeId ? { id: { not: excludeId } } : {}),
            },
            select: { id: true },
        });
    }

    static create(data: Prisma.CategoryUncheckedCreateInput) {
        return prisma.category.create({ data, select: CATEGORY_SELECT });
    }

    static update(id: string, data: Prisma.CategoryUncheckedUpdateInput, db: DbClient = prisma) {
        return db.category.update({ where: { id }, data, select: CATEGORY_SELECT });
    }

    static deleteCategoryBudgets(categoryId: string, db: DbClient = prisma) {
        return db.categoryBudget.deleteMany({ where: { categoryId } });
    }

    static delete(id: string) {
        return prisma.category.delete({ where: { id }, select: { id: true } });
    }
}
