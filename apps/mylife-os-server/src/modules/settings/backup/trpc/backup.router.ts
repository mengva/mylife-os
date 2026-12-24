import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getSettingsBackupValidation } from "@workspace/shared/schema/settings";
import { tRPCBackupController as Controller } from "./backup.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const { zodValidationExportBackup } = getSettingsBackupValidation();

export const tRPCSettingsBackupRouter = router({
    summary: protectedProcedure.query(({ ctx }) => Controller.summary(ctx)),
    /** A mutation so the (possibly large) export only runs when the user asks for it. */
    export: protectedProcedure.input(zodValidationExportBackup).mutation(({ ctx, input }) => Controller.export(ctx, input)),
});
