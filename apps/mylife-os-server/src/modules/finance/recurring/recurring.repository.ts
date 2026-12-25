import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

const RECURRING_SELECT = {
    id: true,
    title: true,
    type: true,
    amount: true,
    currencyCode: true,
    interval: true,
    startDate: true,
    endDate: true,
    nextDueAt: true,
    isActive: true,
    categoryId: true,
    accountId: true,
    createdAt: true,
    account: { select: { id: true, name: true, currencyCode: true, isActive: true } },
    category: { select: { id: true, name: true, icon: true, color: true } },
} satisfies Prisma.RecurringExpenseSelect;

export type RecurringRow = Prisma.RecurringExpenseGetPayload<{ select: typeof RECURRING_SELECT }>;

const LOG_SELECT = {
    id: true,
    dueAt: true,
    transaction: {
        select: { id: true, amount: true, transactionAt: true, account: { select: { name: true, currencyCode: true } } },
    },
} satisfies Prisma.RecurringExpenseLogSelect;

export type RecurringLogRow = Prisma.RecurringExpenseLogGetPayload<{ select: typeof LOG_SELECT }>;

export class FinanceRecurringRepository {
    static findMany(userId: string, includeInactive: boolean) {
        return prisma.recurringExpense.findMany({
            where: { userId, ...(includeInactive ? {} : { isActive: true }) },
            select: RECURRING_SELECT,
            orderBy: [{ isActive: "desc" }, { nextDueAt: "asc" }, { createdAt: "asc" }],
        });
    }

    static findById(userId: string, id: string) {
        return prisma.recurringExpense.findFirst({ where: { id, userId }, select: RECURRING_SELECT });
    }

    static create(data: Prisma.RecurringExpenseUncheckedCreateInput) {
        return prisma.recurringExpense.create({ data, select: RECURRING_SELECT });
    }

    static update(id: string, data: Prisma.RecurringExpenseUncheckedUpdateInput, db: DbClient) {
        return db.recurringExpense.update({ where: { id }, data, select: RECURRING_SELECT });
    }

    /**
     * Moves the item from one due date to the next. False when it is no longer on `from`: another
     * request handled that date first (the row stays locked until the transaction ends).
     */
    static async moveDue(id: string, from: Date, to: Date, db: DbClient): Promise<boolean> {
        const { count } = await db.recurringExpense.updateMany({ where: { id, nextDueAt: from }, data: { nextDueAt: to } });
        return count === 1;
    }

    /** The latest due date already recorded or skipped. */
    static async findLastHandled(recurringExpenseId: string): Promise<Date | null> {
        const { _max } = await prisma.recurringExpenseLog.aggregate({ where: { recurringExpenseId }, _max: { dueAt: true } });
        return _max.dueAt;
    }

    static createLog(data: Prisma.RecurringExpenseLogUncheckedCreateInput, db: DbClient) {
        return db.recurringExpenseLog.create({ data, select: { id: true } });
    }

    static findLogs(recurringExpenseId: string, page: number, limit: number) {
        const where = { recurringExpenseId };
        return Promise.all([
            prisma.recurringExpenseLog.findMany({
                where,
                select: LOG_SELECT,
                orderBy: { dueAt: "desc" },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.recurringExpenseLog.count({ where }),
        ]);
    }

    static findLog(userId: string, id: string) {
        return prisma.recurringExpenseLog.findFirst({
            where: { id, recurringExpense: { userId } },
            select: { id: true, dueAt: true, transactionId: true, recurringExpense: { select: RECURRING_SELECT } },
        });
    }

    /** Gives a due date without a transaction this one. False when another request gave it one first. */
    static async linkTransaction(logId: string, transactionId: string, db: DbClient): Promise<boolean> {
        const { count } = await db.recurringExpenseLog.updateMany({ where: { id: logId, transactionId: null }, data: { transactionId } });
        return count === 1;
    }

    static createTransaction(data: Prisma.TransactionUncheckedCreateInput, db: DbClient) {
        return db.transaction.create({ data, select: { id: true, amount: true, transactionAt: true } });
    }
}
