import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getFinanceSavingsValidation } from "@/server/packages/schema/finance";
import { tRPCFinanceSavingsController as Controller } from "./savings.controller";

const {
    zodValidationListSavingsGoals,
    zodValidationGetSavingsGoal,
    zodValidationCreateSavingsGoal,
    zodValidationUpdateSavingsGoal,
    zodValidationDeleteSavingsGoal,
    zodValidationAddSavingsContribution,
    zodValidationDeleteSavingsContribution,
} = getFinanceSavingsValidation();

export const tRPCFinanceSavingsRouter = router({
    list: protectedProcedure.input(zodValidationListSavingsGoals).query(({ ctx, input }) => Controller.list(ctx, input)),
    get: protectedProcedure.input(zodValidationGetSavingsGoal).query(({ ctx, input }) => Controller.get(ctx, input)),
    create: protectedProcedure.input(zodValidationCreateSavingsGoal).mutation(({ ctx, input }) => Controller.create(ctx, input)),
    update: protectedProcedure.input(zodValidationUpdateSavingsGoal).mutation(({ ctx, input }) => Controller.update(ctx, input)),
    delete: protectedProcedure.input(zodValidationDeleteSavingsGoal).mutation(({ ctx, input }) => Controller.remove(ctx, input)),
    addContribution: protectedProcedure
        .input(zodValidationAddSavingsContribution)
        .mutation(({ ctx, input }) => Controller.addContribution(ctx, input)),
    deleteContribution: protectedProcedure
        .input(zodValidationDeleteSavingsContribution)
        .mutation(({ ctx, input }) => Controller.removeContribution(ctx, input)),
});
