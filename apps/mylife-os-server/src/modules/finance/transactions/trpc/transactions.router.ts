import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getFinanceTransactionsValidation } from "@workspace/shared/schema/finance";
import { tRPCFinanceAttachmentsRouter } from "../../attachments/trpc/attachments.router";
import { tRPCFinanceTransactionsController as Controller } from "./transactions.controller";

const {
    zodValidationListTransactions,
    zodValidationCreateTransaction,
    zodValidationUpdateTransaction,
    zodValidationDeleteTransaction,
} = getFinanceTransactionsValidation();

export const tRPCFinanceTransactionsRouter = router({
    list: protectedProcedure.input(zodValidationListTransactions).query(({ ctx, input }) => Controller.list(ctx, input)),
    create: protectedProcedure.input(zodValidationCreateTransaction).mutation(({ ctx, input }) => Controller.create(ctx, input)),
    update: protectedProcedure.input(zodValidationUpdateTransaction).mutation(({ ctx, input }) => Controller.update(ctx, input)),
    delete: protectedProcedure.input(zodValidationDeleteTransaction).mutation(({ ctx, input }) => Controller.remove(ctx, input)),
    /** Receipts of one transaction. */
    attachments: tRPCFinanceAttachmentsRouter,
});
