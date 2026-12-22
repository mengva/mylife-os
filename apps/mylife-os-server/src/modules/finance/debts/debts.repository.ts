import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

const DEBT_SELECT = {
    id: true,
    direction: true,
    personName: true,
    title: true,
    description: true,
    principalAmount: true,
    dueDate: true,
    status: true,
    createdAt: true,
    _count: { select: { payments: true } },
} satisfies Prisma.DebtSelect;

export type DebtRow = Prisma.DebtGetPayload<{ select: typeof DEBT_SELECT }>;

const PAYMENT_SELECT = {
    id: true,
    accountId: true,
    transactionId: true,
    amount: true,
    paidAt: true,
    note: true,
    account: { select: { name: true } },
} satisfies Prisma.DebtPaymentSelect;

export type DebtPaymentRow = Prisma.DebtPaymentGetPayload<{ select: typeof PAYMENT_SELECT }>;

export class FinanceDebtsRepository {
    static findMany(userId: string, where: Prisma.DebtWhereInput) {
        return prisma.debt.findMany({
            where: { ...where, userId },
            select: DEBT_SELECT,
            orderBy: [{ status: "asc" }, { dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
        });
    }

    static findById(userId: string, id: string, db: DbClient = prisma) {
        return db.debt.findFirst({ where: { id, userId }, select: DEBT_SELECT });
    }

    static findPayments(debtId: string) {
        return prisma.debtPayment.findMany({
            where: { debtId },
            select: PAYMENT_SELECT,
            orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
        });
    }

    static findPaymentTransactionIds(debtId: string, db: DbClient = prisma) {
        return db.debtPayment.findMany({ where: { debtId }, select: { transactionId: true } });
    }

    /** Paid amount per debt of the user. */
    static sumPaidByDebt(userId: string) {
        return prisma.debtPayment.groupBy({
            by: ["debtId"],
            where: { debt: { userId } },
            _sum: { amount: true },
        });
    }

    static async sumPaid(debtId: string, db: DbClient = prisma) {
        const result = await db.debtPayment.aggregate({ where: { debtId }, _sum: { amount: true } });
        return result._sum.amount ?? BigInt(0);
    }

    static create(data: Prisma.DebtUncheckedCreateInput) {
        return prisma.debt.create({ data, select: DEBT_SELECT });
    }

    static update(id: string, data: Prisma.DebtUncheckedUpdateInput, db: DbClient = prisma) {
        return db.debt.update({ where: { id }, data, select: DEBT_SELECT });
    }

    static delete(id: string, db: DbClient = prisma) {
        return db.debt.delete({ where: { id }, select: { id: true } });
    }

    static createTransaction(data: Prisma.TransactionUncheckedCreateInput, db: DbClient) {
        return db.transaction.create({ data, select: { id: true } });
    }

    static deleteTransactions(ids: string[], db: DbClient) {
        return db.transaction.deleteMany({ where: { id: { in: ids } } });
    }

    static createPayment(data: Prisma.DebtPaymentUncheckedCreateInput, db: DbClient) {
        return db.debtPayment.create({ data, select: PAYMENT_SELECT });
    }

    static findPayment(userId: string, id: string) {
        return prisma.debtPayment.findFirst({
            where: { id, debt: { userId } },
            select: { id: true, debtId: true, transactionId: true },
        });
    }

    static deletePayment(id: string, db: DbClient) {
        return db.debtPayment.delete({ where: { id }, select: { id: true } });
    }
}
