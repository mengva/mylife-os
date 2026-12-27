import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

const ATTACHMENT_SELECT = {
    id: true,
    transactionId: true,
    assetId: true,
    createdAt: true,
    asset: { select: { fileName: true } },
} satisfies Prisma.TransactionAttachmentSelect;

export type AttachmentRow = Prisma.TransactionAttachmentGetPayload<{ select: typeof ATTACHMENT_SELECT }>;

export class FinanceAttachmentsRepository {
    static transaction<T>(run: (db: Prisma.TransactionClient) => Promise<T>): Promise<T> {
        return prisma.$transaction(run);
    }

    /** The receipts of the user's transaction, oldest first; null when the transaction is not theirs. */
    static async findOfTransaction(userId: string, transactionId: string): Promise<AttachmentRow[] | null> {
        const transaction = await prisma.transaction.findFirst({
            where: { id: transactionId, userId },
            select: { attachments: { select: ATTACHMENT_SELECT, orderBy: [{ createdAt: "asc" }, { id: "asc" }] } },
        });
        return transaction?.attachments ?? null;
    }

    /**
     * Locks the user's transaction until the database transaction ends, so receipts are added one
     * after the other and the limit holds. False when the transaction is not theirs.
     */
    static async lockTransaction(userId: string, transactionId: string, db: DbClient): Promise<boolean> {
        const { count } = await db.transaction.updateMany({ where: { id: transactionId, userId }, data: { updatedAt: new Date() } });
        return count === 1;
    }

    static count(transactionId: string, db: DbClient = prisma) {
        return db.transactionAttachment.count({ where: { transactionId } });
    }

    static create(data: { userId: string; transactionId: string; assetId: string }, db: DbClient = prisma) {
        return db.transactionAttachment.create({ data, select: ATTACHMENT_SELECT });
    }
}
