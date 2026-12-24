import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getSettingsTrashValidation } from "@workspace/shared/schema/settings";
import { tRPCTrashController as Controller } from "./trash.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const { zodValidationListTrash, zodValidationTrashItemById } = getSettingsTrashValidation();

/** Items get here from the modules' delete actions (journal, transactions, transfers). */
export const tRPCSettingsTrashRouter = router({
    list: protectedProcedure.input(zodValidationListTrash).query(({ ctx, input }) => Controller.list(ctx, input)),
    restore: protectedProcedure
        .input(zodValidationTrashItemById)
        .mutation(({ ctx, input }) => Controller.restore(ctx, input)),
    deleteForever: protectedProcedure
        .input(zodValidationTrashItemById)
        .mutation(({ ctx, input }) => Controller.deleteForever(ctx, input)),
    empty: protectedProcedure.mutation(({ ctx }) => Controller.empty(ctx)),
});
