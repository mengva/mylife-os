import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getSettingsPreferencesValidation } from "@workspace/shared/schema/settings";
import { tRPCPreferencesController as Controller } from "./preferences.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const { zodValidationUpdatePreferences } = getSettingsPreferencesValidation();

export const tRPCSettingsPreferencesRouter = router({
    get: protectedProcedure.query(({ ctx }) => Controller.get(ctx)),
    update: protectedProcedure
        .input(zodValidationUpdatePreferences)
        .mutation(({ ctx, input }) => Controller.update(ctx, input)),
});
