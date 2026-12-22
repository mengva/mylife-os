import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getSettingsActivityHistoryValidation } from "@/server/packages/schema/settings";
import { tRPCActivityHistoryController as Controller } from "./activity-history.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const { zodValidationListActivityHistory, zodValidationActivityHistoryById } = getSettingsActivityHistoryValidation();

/** Read-only: audit entries are written by the services that make the changes. */
export const tRPCSettingsActivityHistoryRouter = router({
    list: protectedProcedure
        .input(zodValidationListActivityHistory)
        .query(({ ctx, input }) => Controller.list(ctx, input)),
    get: protectedProcedure
        .input(zodValidationActivityHistoryById)
        .query(({ ctx, input }) => Controller.get(ctx, input)),
    entities: protectedProcedure.query(({ ctx }) => Controller.entities(ctx)),
});
