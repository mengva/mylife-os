import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getHabitsValidation } from "@workspace/shared/schema/personal-growth";
import { tRPCHabitsController as Controller } from "./habits.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const {
    zodValidationHabitsOverview,
    zodValidationHabitById,
    zodValidationCreateHabit,
    zodValidationUpdateHabit,
    zodValidationSetHabitActive,
    zodValidationToggleHabitLog,
} = getHabitsValidation();

export const tRPCHabitsRouter = router({
    overview: protectedProcedure
        .input(zodValidationHabitsOverview)
        .query(({ ctx, input }) => Controller.overview(ctx, input)),
    create: protectedProcedure.input(zodValidationCreateHabit).mutation(({ ctx, input }) => Controller.create(ctx, input)),
    update: protectedProcedure.input(zodValidationUpdateHabit).mutation(({ ctx, input }) => Controller.update(ctx, input)),
    setActive: protectedProcedure
        .input(zodValidationSetHabitActive)
        .mutation(({ ctx, input }) => Controller.setActive(ctx, input)),
    remove: protectedProcedure.input(zodValidationHabitById).mutation(({ ctx, input }) => Controller.remove(ctx, input)),
    toggleLog: protectedProcedure
        .input(zodValidationToggleHabitLog)
        .mutation(({ ctx, input }) => Controller.toggleLog(ctx, input)),
});
