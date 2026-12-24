import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getFinanceCategoriesValidation } from "@workspace/shared/schema/finance";
import { tRPCFinanceCategoriesController as Controller } from "./categories.controller";

const {
    zodValidationListCategories,
    zodValidationCreateCategory,
    zodValidationUpdateCategory,
    zodValidationDeleteCategory,
} = getFinanceCategoriesValidation();

export const tRPCFinanceCategoriesRouter = router({
    list: protectedProcedure.input(zodValidationListCategories).query(({ ctx, input }) => Controller.list(ctx, input)),
    create: protectedProcedure.input(zodValidationCreateCategory).mutation(({ ctx, input }) => Controller.create(ctx, input)),
    update: protectedProcedure.input(zodValidationUpdateCategory).mutation(({ ctx, input }) => Controller.update(ctx, input)),
    delete: protectedProcedure.input(zodValidationDeleteCategory).mutation(({ ctx, input }) => Controller.remove(ctx, input)),
});
