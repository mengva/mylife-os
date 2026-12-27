import {
    TRANSACTION_MAX_ATTACHMENTS,
    type ZodValidationAddTransactionAttachment,
    type ZodValidationDeleteTransactionAttachment,
    type ZodValidationListTransactionAttachments,
} from "@workspace/shared/schema/finance";
import { getFinanceMessage } from "@/server/locales/finance/locale.finance";
import { MediaServices } from "@/server/modules/media/media.services";
import { mediaError } from "@/server/modules/media/media.utils";
import { toReceiptThumbnailUrl, toReceiptUrl } from "@/server/modules/media/media.receiptLink";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { AppError } from "@/server/utils/util.errors";
import { financeError, type FinanceActor } from "../finance.utils";
import { FinanceAttachmentsRepository as Repo, type AttachmentRow } from "./attachments.repository";
import type { TransactionAttachmentDto, TransactionAttachmentListDto } from "./attachments.type";

/** Prisma unique violation: here only the file, when it is added twice at the same time. */
const isUniqueViolation = (error: unknown): boolean =>
    typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";

const toDto = (actor: FinanceActor, row: AttachmentRow): TransactionAttachmentDto => ({
    id: row.id,
    transactionId: row.transactionId,
    fileName: row.asset.fileName,
    url: toReceiptUrl(actor.userId, row.assetId),
    thumbnailUrl: toReceiptThumbnailUrl(actor.userId, row.assetId),
    createdAt: row.createdAt.toISOString(),
});

const limitReached = (actor: FinanceActor): never => {
    throw new AppError(getFinanceMessage(actor.locale, "attachmentLimit", { max: TRANSACTION_MAX_ATTACHMENTS }), "CONFLICT");
};

/** Receipts of transactions. Also for transactions made by a debt payment or a savings contribution. */
export class FinanceAttachmentsServices {
    static async list(actor: FinanceActor, input: ZodValidationListTransactionAttachments): Promise<TransactionAttachmentListDto> {
        const rows = await Repo.findOfTransaction(actor.userId, input.transactionId);
        if (!rows) return financeError(actor, "transactionNotFound", "NOT_FOUND");
        return { items: rows.map((row) => toDto(actor, row)), max: TRANSACTION_MAX_ATTACHMENTS };
    }

    /** Adds an uploaded image (media.createImageUpload with TRANSACTION_RECEIPT) to a transaction. */
    static async add(actor: FinanceActor, { transactionId, assetId }: ZodValidationAddTransactionAttachment): Promise<TransactionAttachmentDto> {
        const existing = await Repo.findOfTransaction(actor.userId, transactionId);
        if (!existing) return financeError(actor, "transactionNotFound", "NOT_FOUND");
        if (existing.length >= TRANSACTION_MAX_ATTACHMENTS) return limitReached(actor);

        // Network call to storage: done before the transaction, so no row stays locked meanwhile.
        const ready = await MediaServices.verifyUpload(actor, assetId, "TRANSACTION_RECEIPT");
        try {
            return await Repo.transaction(async (db) => {
                if (!(await Repo.lockTransaction(actor.userId, transactionId, db))) {
                    return financeError(actor, "transactionNotFound", "NOT_FOUND");
                }
                // Counted again under the lock: several receipts can arrive at once.
                if ((await Repo.count(transactionId, db)) >= TRANSACTION_MAX_ATTACHMENTS) return limitReached(actor);
                await MediaServices.markReady(assetId, ready, db);
                return toDto(actor, await Repo.create({ userId: actor.userId, transactionId, assetId }, db));
            });
        } catch (error) {
            if (isUniqueViolation(error)) return mediaError(actor, "assetInUse", "CONFLICT");
            throw error;
        }
    }

    /** Moves a receipt to the trash (restorable for TRASH_RETENTION_DAYS); `trashItemId` lets the client offer "Undo". */
    static async remove(
        actor: FinanceActor,
        { transactionAttachmentId }: ZodValidationDeleteTransactionAttachment
    ): Promise<{ id: string; trashItemId: string }> {
        const trashItemId = await TrashServices.trash(actor.userId, "receipt", transactionAttachmentId);
        if (!trashItemId) return financeError(actor, "attachmentNotFound", "NOT_FOUND");
        return { id: transactionAttachmentId, trashItemId };
    }
}
