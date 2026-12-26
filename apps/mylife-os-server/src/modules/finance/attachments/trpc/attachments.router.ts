import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getFinanceTransactionsValidation } from "@workspace/shared/schema/finance";
import { tRPCFinanceAttachmentsController as Controller } from "./attachments.controller";

const { zodValidationListTransactionAttachments, zodValidationAddTransactionAttachment, zodValidationDeleteTransactionAttachment } =
    getFinanceTransactionsValidation();

/** Receipts of transactions, under finance.transactions.attachments. */
export const tRPCFinanceAttachmentsRouter = router({
    list: protectedProcedure.input(zodValidationListTransactionAttachments).query(({ ctx, input }) => Controller.list(ctx, input)),
    add: protectedProcedure.input(zodValidationAddTransactionAttachment).mutation(({ ctx, input }) => Controller.add(ctx, input)),
    remove: protectedProcedure.input(zodValidationDeleteTransactionAttachment).mutation(({ ctx, input }) => Controller.remove(ctx, input)),
});
