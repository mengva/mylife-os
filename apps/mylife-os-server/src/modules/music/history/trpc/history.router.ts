import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getMusicHistoryValidation } from "@workspace/shared/schema/music";
import { tRPCMusicHistoryController as Controller } from "./history.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const { zodValidationListHistory, zodValidationHistorySummary, zodValidationHistoryById } = getMusicHistoryValidation();

export const tRPCMusicHistoryRouter = router({
    list: protectedProcedure.input(zodValidationListHistory).query(({ ctx, input }) => Controller.list(ctx, input)),
    summary: protectedProcedure
        .input(zodValidationHistorySummary)
        .query(({ ctx, input }) => Controller.summary(ctx, input)),
    remove: protectedProcedure
        .input(zodValidationHistoryById)
        .mutation(({ ctx, input }) => Controller.remove(ctx, input.id)),
    clear: protectedProcedure.mutation(({ ctx }) => Controller.clear(ctx)),
});
