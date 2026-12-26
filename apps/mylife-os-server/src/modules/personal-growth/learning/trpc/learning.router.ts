import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getLearningValidation } from "@workspace/shared/schema/personal-growth";
import { tRPCLearningController as Controller } from "./learning.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const {
    zodValidationListLearning,
    zodValidationLearningOverview,
    zodValidationLearningById,
    zodValidationCreateLearning,
    zodValidationUpdateLearning,
} = getLearningValidation();

export const tRPCLearningRouter = router({
    list: protectedProcedure.input(zodValidationListLearning).query(({ ctx, input }) => Controller.list(ctx, input)),
    overview: protectedProcedure
        .input(zodValidationLearningOverview)
        .query(({ ctx, input }) => Controller.overview(ctx, input)),
    create: protectedProcedure.input(zodValidationCreateLearning).mutation(({ ctx, input }) => Controller.create(ctx, input)),
    update: protectedProcedure.input(zodValidationUpdateLearning).mutation(({ ctx, input }) => Controller.update(ctx, input)),
    remove: protectedProcedure.input(zodValidationLearningById).mutation(({ ctx, input }) => Controller.remove(ctx, input)),
});
