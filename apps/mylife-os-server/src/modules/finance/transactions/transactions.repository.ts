import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

const TRANSACTION_SELECT = {
    id: true,
    accountId: true,
    categoryId: true,
    type: true,
    bucket: true,
    amount: true,
    note: true,
    totalBillAmount: true,
    sharedWith: true,
    isSettled: true,
    transactionAt: true,
    createdAt: true,
    account: { select: { name: true, currencyCode: true } },
    category: { select: { name: true, icon: true, color: true } },
    debtPayment: { select: { id: true } },
    savingsContribution: { select: { id: true } },
    _count: { select: { attachments: true } },
} satisfies Prisma.TransactionSelect;

export type TransactionRow = Prisma.TransactionGetPayload<{ select: typeof TRANSACTION_SELECT }>;

export class FinanceTransactionsRepository {
    static findPage(where: Prisma.TransactionWhereInput, skip: number, take: number) {
        return Promise.all([
            prisma.transaction.findMany({
                where,
                select: TRANSACTION_SELECT,
                orderBy: [{ transactionAt: "desc" }, { createdAt: "desc" }],
                skip,
                take,
            }),
            prisma.transaction.count({ where }),
            // Per account: its currency is the currency of the amounts.
            prisma.transaction.groupBy({ by: ["accountId", "type"], where, _sum: { amount: true } }),
        ]);
    }

    static findAccountCurrencies(userId: string) {
        return prisma.financeAccount.findMany({ where: { userId }, select: { id: true, currencyCode: true } });
    }

    static findRecent(userId: string, take: number) {
        return prisma.transaction.findMany({
            where: { userId },
            select: TRANSACTION_SELECT,
            orderBy: [{ transactionAt: "desc" }, { createdAt: "desc" }],
            take,
        });
    }

    static findById(userId: string, id: string) {
        return prisma.transaction.findFirst({ where: { id, userId }, select: TRANSACTION_SELECT });
    }

    static create(data: Prisma.TransactionUncheckedCreateInput) {
        return prisma.transaction.create({ data, select: TRANSACTION_SELECT });
    }

    static update(id: string, data: Prisma.TransactionUncheckedUpdateInput) {
        return prisma.transaction.update({ where: { id }, data, select: TRANSACTION_SELECT });
    }
}
