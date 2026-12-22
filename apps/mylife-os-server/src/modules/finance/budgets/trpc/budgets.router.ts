import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getFinanceBudgetsValidation } from "@/server/packages/schema/finance";
import { tRPCFinanceBudgetsController as Controller } from "./budgets.controller";

const {
    zodValidationGetBudget,
    zodValidationUpsertBudget,
    zodValidationSetCategoryBudget,
    zodValidationDeleteCategoryBudget,
} = getFinanceBudgetsValidation();

export const tRPCFinanceBudgetsRouter = router({
    get: protectedProcedure.input(zodValidationGetBudget).query(({ ctx, input }) => Controller.get(ctx, input)),
    upsert: protectedProcedure.input(zodValidationUpsertBudget).mutation(({ ctx, input }) => Controller.upsert(ctx, input)),
    setCategoryBudget: protectedProcedure
        .input(zodValidationSetCategoryBudget)
        .mutation(({ ctx, input }) => Controller.setCategoryBudget(ctx, input)),
    deleteCategoryBudget: protectedProcedure
        .input(zodValidationDeleteCategoryBudget)
        .mutation(({ ctx, input }) => Controller.deleteCategoryBudget(ctx, input)),
});
