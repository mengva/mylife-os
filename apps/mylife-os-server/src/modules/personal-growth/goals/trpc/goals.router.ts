import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getGoalsValidation } from "@/server/packages/schema/personal-growth";
import { tRPCGoalsController as Controller } from "./goals.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const {
    zodValidationListGoals,
    zodValidationGoalById,
    zodValidationCreateGoal,
    zodValidationUpdateGoal,
    zodValidationUpdateGoalProgress,
} = getGoalsValidation();

export const tRPCGoalsRouter = router({
    list: protectedProcedure.input(zodValidationListGoals).query(({ ctx, input }) => Controller.list(ctx, input)),
    get: protectedProcedure.input(zodValidationGoalById).query(({ ctx, input }) => Controller.get(ctx, input)),
    create: protectedProcedure.input(zodValidationCreateGoal).mutation(({ ctx, input }) => Controller.create(ctx, input)),
    update: protectedProcedure.input(zodValidationUpdateGoal).mutation(({ ctx, input }) => Controller.update(ctx, input)),
    updateProgress: protectedProcedure
        .input(zodValidationUpdateGoalProgress)
        .mutation(({ ctx, input }) => Controller.updateProgress(ctx, input)),
    remove: protectedProcedure.input(zodValidationGoalById).mutation(({ ctx, input }) => Controller.remove(ctx, input)),
});
