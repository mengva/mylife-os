import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

/** Works with both the prisma client and an interactive transaction client. */
type DbClient = Prisma.TransactionClient | typeof prisma;

const ACCOUNT_SELECT = {
    id: true,
    name: true,
    type: true,
    currencyCode: true,
    channelCode: true,
    channelName: true,
    accountNumber: true,
    openingBalance: true,
    note: true,
    isDefault: true,
    isActive: true,
    createdAt: true,
} satisfies Prisma.FinanceAccountSelect;

export type AccountRow = Prisma.FinanceAccountGetPayload<{ select: typeof ACCOUNT_SELECT }>;

const TRANSFER_SELECT = {
    id: true,
    fromAccountId: true,
    toAccountId: true,
    amount: true,
    toAmount: true,
    note: true,
    transferredAt: true,
    fromAccount: { select: { name: true, currencyCode: true } },
    toAccount: { select: { name: true, currencyCode: true } },
} satisfies Prisma.TransferSelect;

export type TransferRow = Prisma.TransferGetPayload<{ select: typeof TRANSFER_SELECT }>;

export class FinanceAccountsRepository {
    // ----- accounts -----

    static findMany(userId: string, includeInactive: boolean, db: DbClient = prisma) {
        return db.financeAccount.findMany({
            where: { userId, ...(includeInactive ? {} : { isActive: true }) },
            select: ACCOUNT_SELECT,
            orderBy: [{ isDefault: "desc" }, { isActive: "desc" }, { createdAt: "asc" }],
        });
    }

    static findById(userId: string, id: string, db: DbClient = prisma) {
        return db.financeAccount.findFirst({ where: { id, userId }, select: ACCOUNT_SELECT });
    }

    static findManyByIds(userId: string, ids: string[], db: DbClient = prisma) {
        return db.financeAccount.findMany({ where: { userId, id: { in: ids } }, select: ACCOUNT_SELECT });
    }

    /** Every currency the accounts of the user are in, archived ones included. */
    static async findCurrencies(userId: string, db: DbClient = prisma): Promise<string[]> {
        const rows = await db.financeAccount.groupBy({ by: ["currencyCode"], where: { userId }, orderBy: { currencyCode: "asc" } });
        return rows.map((row) => row.currencyCode);
    }

    static countActive(userId: string, db: DbClient = prisma) {
        return db.financeAccount.count({ where: { userId, isActive: true } });
    }

    static findOldestActive(userId: string, excludeId: string, db: DbClient = prisma) {
        return db.financeAccount.findFirst({
            where: { userId, isActive: true, id: { not: excludeId } },
            orderBy: { createdAt: "asc" },
            select: { id: true },
        });
    }

    static create(data: Prisma.FinanceAccountUncheckedCreateInput, db: DbClient = prisma) {
        return db.financeAccount.create({ data, select: ACCOUNT_SELECT });
    }

    static update(id: string, data: Prisma.FinanceAccountUncheckedUpdateInput, db: DbClient = prisma) {
        return db.financeAccount.update({ where: { id }, data, select: ACCOUNT_SELECT });
    }

    /** Removes the default flag from every account of the user except `keepId`. */
    static clearDefault(userId: string, keepId: string | null, db: DbClient = prisma) {
        return db.financeAccount.updateMany({
            where: { userId, isDefault: true, ...(keepId ? { id: { not: keepId } } : {}) },
            data: { isDefault: false },
        });
    }

    /** Number of rows that reference the account (Restrict relations block deletion). */
    static async countReferences(accountId: string, db: DbClient = prisma) {
        const [transactions, sent, received, debtPayments] = await Promise.all([
            db.transaction.count({ where: { accountId } }),
            db.transfer.count({ where: { fromAccountId: accountId } }),
            db.transfer.count({ where: { toAccountId: accountId } }),
            db.debtPayment.count({ where: { accountId } }),
        ]);
        return transactions + sent + received + debtPayments;
    }

    // ----- balances -----

    static sumTransactionsByAccount(userId: string, db: DbClient = prisma) {
        return db.transaction.groupBy({
            by: ["accountId", "type"],
            where: { userId },
            _sum: { amount: true },
        });
    }

    static sumTransfersOut(userId: string, db: DbClient = prisma) {
        return db.transfer.groupBy({ by: ["fromAccountId"], where: { userId }, _sum: { amount: true } });
    }

    /**
     * What each account received, in its currency: `toAmount` of a transfer between two currencies, otherwise
     * `amount`. An account that received both kinds has two rows.
     */
    static async sumTransfersIn(userId: string, db: DbClient = prisma) {
        const [sameCurrency, converted] = await Promise.all([
            db.transfer.groupBy({ by: ["toAccountId"], where: { userId, toAmount: null }, _sum: { amount: true } }),
            db.transfer.groupBy({ by: ["toAccountId"], where: { userId, toAmount: { not: null } }, _sum: { toAmount: true } }),
        ]);
        return [
            ...sameCurrency,
            ...converted.map((row) => ({ toAccountId: row.toAccountId, _sum: { amount: row._sum.toAmount } })),
        ];
    }

    // ----- transfers -----

    static findTransfers(userId: string, accountId: string | undefined, skip: number, take: number) {
        const where: Prisma.TransferWhereInput = {
            userId,
            ...(accountId ? { OR: [{ fromAccountId: accountId }, { toAccountId: accountId }] } : {}),
        };
        return prisma.$transaction([
            prisma.transfer.findMany({
                where,
                select: TRANSFER_SELECT,
                orderBy: [{ transferredAt: "desc" }, { createdAt: "desc" }],
                skip,
                take,
            }),
            prisma.transfer.count({ where }),
        ]);
    }

    static findTransferById(userId: string, id: string) {
        return prisma.transfer.findFirst({ where: { id, userId }, select: TRANSFER_SELECT });
    }

    static createTransfer(data: Prisma.TransferUncheckedCreateInput) {
        return prisma.transfer.create({ data, select: TRANSFER_SELECT });
    }
}
