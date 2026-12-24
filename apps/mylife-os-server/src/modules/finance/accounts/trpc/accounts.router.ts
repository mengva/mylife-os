import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getFinanceAccountsValidation } from "@workspace/shared/schema/finance";
import { tRPCFinanceAccountsController as Controller } from "./accounts.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const {
    zodValidationListAccounts,
    zodValidationCreateAccount,
    zodValidationUpdateAccount,
    zodValidationDeleteAccount,
    zodValidationListTransfers,
    zodValidationCreateTransfer,
    zodValidationDeleteTransfer,
} = getFinanceAccountsValidation();

export const tRPCFinanceAccountsRouter = router({
    list: protectedProcedure.input(zodValidationListAccounts).query(({ ctx, input }) => Controller.list(ctx, input)),
    create: protectedProcedure.input(zodValidationCreateAccount).mutation(({ ctx, input }) => Controller.create(ctx, input)),
    update: protectedProcedure.input(zodValidationUpdateAccount).mutation(({ ctx, input }) => Controller.update(ctx, input)),
    delete: protectedProcedure.input(zodValidationDeleteAccount).mutation(({ ctx, input }) => Controller.remove(ctx, input)),
    listTransfers: protectedProcedure
        .input(zodValidationListTransfers)
        .query(({ ctx, input }) => Controller.listTransfers(ctx, input)),
    createTransfer: protectedProcedure
        .input(zodValidationCreateTransfer)
        .mutation(({ ctx, input }) => Controller.createTransfer(ctx, input)),
    deleteTransfer: protectedProcedure
        .input(zodValidationDeleteTransfer)
        .mutation(({ ctx, input }) => Controller.removeTransfer(ctx, input)),
});
