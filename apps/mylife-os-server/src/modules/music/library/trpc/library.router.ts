import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getMusicLibraryValidation } from "@/server/packages/schema/music";
import { tRPCMusicLibraryController as Controller } from "./library.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const {
    zodValidationListLibrary,
    zodValidationListListeningHistory,
    zodValidationRecordListen,
} = getMusicLibraryValidation();

export const tRPCMusicLibraryRouter = router({
    list: protectedProcedure.input(zodValidationListLibrary).query(({ ctx, input }) => Controller.list(ctx, input)),
    stats: protectedProcedure.query(({ ctx }) => Controller.stats(ctx)),
    history: protectedProcedure
        .input(zodValidationListListeningHistory)
        .query(({ ctx, input }) => Controller.history(ctx, input)),
    recordListen: protectedProcedure
        .input(zodValidationRecordListen)
        .mutation(({ ctx, input }) => Controller.recordListen(ctx, input)),
});
