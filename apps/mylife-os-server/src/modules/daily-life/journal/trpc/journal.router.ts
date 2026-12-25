import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getDailyLifeJournalValidation } from "@workspace/shared/schema/daily-life";
import { tRPCJournalController as Controller } from "./journal.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const { zodValidationJournalByDate, zodValidationSaveJournal, zodValidationSaveMood, zodValidationDeleteJournal } =
    getDailyLifeJournalValidation();

export const tRPCDailyLifeJournalRouter = router({
    list: protectedProcedure.query(({ ctx }) => Controller.list(ctx)),
    getByDate: protectedProcedure
        .input(zodValidationJournalByDate)
        .query(({ ctx, input }) => Controller.getByDate(ctx, input)),
    save: protectedProcedure.input(zodValidationSaveJournal).mutation(({ ctx, input }) => Controller.save(ctx, input)),
    getMood: protectedProcedure
        .input(zodValidationJournalByDate)
        .query(({ ctx, input }) => Controller.getMood(ctx, input)),
    saveMood: protectedProcedure
        .input(zodValidationSaveMood)
        .mutation(({ ctx, input }) => Controller.saveMood(ctx, input)),
    remove: protectedProcedure
        .input(zodValidationDeleteJournal)
        .mutation(({ ctx, input }) => Controller.remove(ctx, input)),
});
