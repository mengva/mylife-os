import type { Prisma } from "@/server/generated/client";
import { MediaRepository, type LegacyFile } from "@/server/modules/media/media.repository";
import type { DbClient, TransactionAttachmentSnapshot, TransactionSnapshot, TrashFile } from "./trash.type";

// Helpers shared by the trash handlers.

export const toDateOnly = (value: Date): string => value.toISOString().slice(0, 10);
export const dateOnlyToDate = (value: string): Date => new Date(`${value}T00:00:00.000Z`);

/** Splits a long id list, so one query never carries too many parameters. */
export const inChunks = <T>(items: T[], size = 5000): T[][] => {
    const chunks: T[][] = [];
    for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size));
    return chunks;
};

/** True when every id is an account of the user. */
export const accountsExist = async (db: DbClient, userId: string, ids: string[]) => {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return true;
    const found = await db.financeAccount.count({ where: { id: { in: unique }, userId } });
    return found === unique.length;
};

/**
 * False when an account now has another currency than when the row was deleted (possible once an account
 * has no entries left): the same number would be worth something else. Without a known currency it passes.
 */
export const accountsKeepCurrency = async (
    db: DbClient,
    userId: string,
    rows: { accountId: string; currencyCode?: string }[]
) => {
    const known = rows.filter((row) => row.currencyCode !== undefined);
    if (known.length === 0) return true;
    const accounts = await db.financeAccount.findMany({
        where: { id: { in: [...new Set(known.map((row) => row.accountId))] }, userId },
        select: { id: true, currencyCode: true },
    });
    const now = new Map(accounts.map((account) => [account.id, account.currencyCode]));
    return known.every((row) => now.get(row.accountId) === row.currencyCode);
};

// ----- transactions (on their own, or with the debt they pay) -----

export const TRANSACTION_INCLUDE = {
    account: { select: { name: true, currencyCode: true } },
    category: { select: { name: true } },
    attachments: true,
    savingsContribution: { select: { id: true } },
    recurringLog: { select: { id: true } },
} satisfies Prisma.TransactionInclude;

export type TransactionWithLinks = Prisma.TransactionGetPayload<{ include: typeof TRANSACTION_INCLUDE }>;

export const toTransactionSnapshot = ({
    account,
    category: _category,
    attachments,
    savingsContribution,
    recurringLog,
    ...transaction
}: TransactionWithLinks): TransactionSnapshot => ({
    transaction,
    currencyCode: account.currencyCode,
    attachments,
    savingsContributionId: savingsContribution?.id ?? null,
    recurringLogId: recurringLog?.id ?? null,
});

/** The files of trashed transactions: released, so the media clean-up removes them once the item can no longer be restored. */
export const releaseAttachmentFiles = async (db: DbClient, snapshots: TransactionSnapshot[]) => {
    const ids = snapshots.flatMap((snapshot) => snapshot.attachments.flatMap((attachment) => (attachment.assetId ? [attachment.assetId] : [])));
    await MediaRepository.markDeleted(ids, db);
};

/** The file columns of an attachment trashed before media phase 3, or null when they are not all there. */
const legacyFileOf = (attachment: TransactionAttachmentSnapshot): LegacyFile | null => {
    const { storageKey, fileName, mimeType, sizeBytes } = attachment;
    if (!storageKey || !fileName || !mimeType || sizeBytes === undefined) return null;
    return { storageKey, fileName, mimeType, sizeBytes, createdAt: attachment.createdAt, isPrivate: true };
};

/** The files of trashed transactions, for TrashHandler.files. */
export const attachmentFiles = (snapshots: TransactionSnapshot[]): TrashFile[] =>
    snapshots.flatMap(({ attachments }) => attachments.flatMap((attachment) => attachment.assetId ?? legacyFileOf(attachment) ?? []));

/**
 * Attachment rows to insert again (only the columns the table has), with their files back to
 * READY. A file already removed from storage is left out (its row would point to nothing);
 * an item trashed before media phase 3 gets its asset made from the row's file columns.
 */
const restoreAttachmentRows = async (db: DbClient, userId: string, attachments: TransactionAttachmentSnapshot[]) => {
    const withAsset: { id: string; transactionId: string; createdAt: Date; assetId: string }[] = [];
    for (const attachment of attachments) {
        const legacy = attachment.assetId ? null : legacyFileOf(attachment);
        const assetId = attachment.assetId ?? (legacy ? await MediaRepository.adoptLegacyFile(userId, legacy, db) : null);
        if (!assetId) continue; // no asset and no file columns: nothing to point to
        withAsset.push({ id: attachment.id, transactionId: attachment.transactionId, createdAt: attachment.createdAt, assetId });
    }
    const live = new Set(await MediaRepository.reclaim(userId, withAsset.map((attachment) => attachment.assetId), db));
    return withAsset.filter((attachment) => live.has(attachment.assetId)).map((attachment) => ({ ...attachment, userId }));
};

/** The account of each transaction with its currency at that time, for accountsKeepCurrency. */
export const accountCurrenciesOf = (snapshots: TransactionSnapshot[]) =>
    snapshots.map(({ transaction, currencyCode }) => ({ accountId: transaction.accountId, currencyCode }));

/**
 * Inserts transactions again with their attachments and links. The caller has checked their accounts.
 * A category deleted since is left empty, as deleting it would have done.
 */
export const insertTransactions = async (db: DbClient, userId: string, snapshots: TransactionSnapshot[]) => {
    const categories = new Map<string, boolean>();
    const categoryExists = async (id: string) => {
        if (!categories.has(id)) {
            categories.set(id, (await db.category.findFirst({ where: { id, userId }, select: { id: true } })) !== null);
        }
        return categories.get(id) === true;
    };

    for (const { transaction, attachments, savingsContributionId, recurringLogId } of snapshots) {
        const categoryId = transaction.categoryId && (await categoryExists(transaction.categoryId)) ? transaction.categoryId : null;
        await db.transaction.create({ data: { ...transaction, userId, categoryId } });

        if (attachments.length > 0) {
            const rows = await restoreAttachmentRows(db, userId, attachments);
            if (rows.length > 0) await db.transactionAttachment.createMany({ data: rows, skipDuplicates: true });
        }
        // Linked again only if the row still exists and nothing else took its place.
        if (savingsContributionId) {
            await db.savingsContribution.updateMany({
                where: { id: savingsContributionId, transactionId: null, savingsGoal: { userId } },
                data: { transactionId: transaction.id },
            });
        }
        if (recurringLogId) {
            await db.recurringExpenseLog.updateMany({
                where: { id: recurringLogId, transactionId: null, recurringExpense: { userId } },
                data: { transactionId: transaction.id },
            });
        }
    }
};
