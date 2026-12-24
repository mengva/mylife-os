import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getFinanceDebtsValidation } from "@workspace/shared/schema/finance";
import { tRPCFinanceDebtsController as Controller } from "./debts.controller";

const {
    zodValidationListDebts,
    zodValidationGetDebt,
    zodValidationCreateDebt,
    zodValidationUpdateDebt,
    zodValidationDeleteDebt,
    zodValidationAddDebtPayment,
    zodValidationDeleteDebtPayment,
} = getFinanceDebtsValidation();

export const tRPCFinanceDebtsRouter = router({
    list: protectedProcedure.input(zodValidationListDebts).query(({ ctx, input }) => Controller.list(ctx, input)),
    get: protectedProcedure.input(zodValidationGetDebt).query(({ ctx, input }) => Controller.get(ctx, input)),
    create: protectedProcedure.input(zodValidationCreateDebt).mutation(({ ctx, input }) => Controller.create(ctx, input)),
    update: protectedProcedure.input(zodValidationUpdateDebt).mutation(({ ctx, input }) => Controller.update(ctx, input)),
    delete: protectedProcedure.input(zodValidationDeleteDebt).mutation(({ ctx, input }) => Controller.remove(ctx, input)),
    addPayment: protectedProcedure
        .input(zodValidationAddDebtPayment)
        .mutation(({ ctx, input }) => Controller.addPayment(ctx, input)),
    deletePayment: protectedProcedure
        .input(zodValidationDeleteDebtPayment)
        .mutation(({ ctx, input }) => Controller.removePayment(ctx, input)),
});
