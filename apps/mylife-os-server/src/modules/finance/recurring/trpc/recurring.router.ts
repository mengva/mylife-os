import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getFinanceRecurringValidation } from "@workspace/shared/schema/finance";
import { tRPCFinanceRecurringController as Controller } from "./recurring.controller";

const {
    zodValidationListRecurring,
    zodValidationCreateRecurring,
    zodValidationUpdateRecurring,
    zodValidationDeleteRecurring,
    zodValidationRecordRecurring,
    zodValidationSkipRecurring,
    zodValidationListRecurringHistory,
    zodValidationRecordRecurringAgain,
} = getFinanceRecurringValidation();

export const tRPCFinanceRecurringRouter = router({
    list: protectedProcedure.input(zodValidationListRecurring).query(({ ctx, input }) => Controller.list(ctx, input)),
    create: protectedProcedure.input(zodValidationCreateRecurring).mutation(({ ctx, input }) => Controller.create(ctx, input)),
    update: protectedProcedure.input(zodValidationUpdateRecurring).mutation(({ ctx, input }) => Controller.update(ctx, input)),
    delete: protectedProcedure.input(zodValidationDeleteRecurring).mutation(({ ctx, input }) => Controller.remove(ctx, input)),
    record: protectedProcedure.input(zodValidationRecordRecurring).mutation(({ ctx, input }) => Controller.record(ctx, input)),
    skip: protectedProcedure.input(zodValidationSkipRecurring).mutation(({ ctx, input }) => Controller.skip(ctx, input)),
    history: protectedProcedure.input(zodValidationListRecurringHistory).query(({ ctx, input }) => Controller.history(ctx, input)),
    recordAgain: protectedProcedure.input(zodValidationRecordRecurringAgain).mutation(({ ctx, input }) => Controller.recordAgain(ctx, input)),
});
