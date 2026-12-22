import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getDailyLifeActivityValidation } from "@/server/packages/schema/daily-life";
import { tRPCActivitiesController as Controller } from "./activities.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const {
    zodValidationListActivities,
    zodValidationActivityById,
    zodValidationCreateActivity,
    zodValidationUpdateActivity,
    zodValidationToggleActivity,
    zodValidationCreateActivityCategory,
} = getDailyLifeActivityValidation();

export const tRPCDailyLifeActivitiesRouter = router({
    list: protectedProcedure.input(zodValidationListActivities).query(({ ctx, input }) => Controller.list(ctx, input)),
    create: protectedProcedure
        .input(zodValidationCreateActivity)
        .mutation(({ ctx, input }) => Controller.create(ctx, input)),
    update: protectedProcedure
        .input(zodValidationUpdateActivity)
        .mutation(({ ctx, input }) => Controller.update(ctx, input)),
    toggle: protectedProcedure
        .input(zodValidationToggleActivity)
        .mutation(({ ctx, input }) => Controller.toggle(ctx, input)),
    remove: protectedProcedure
        .input(zodValidationActivityById)
        .mutation(({ ctx, input }) => Controller.remove(ctx, input)),
    categories: router({
        list: protectedProcedure.query(({ ctx }) => Controller.listCategories(ctx)),
        create: protectedProcedure
            .input(zodValidationCreateActivityCategory)
            .mutation(({ ctx, input }) => Controller.createCategory(ctx, input)),
    }),
});
