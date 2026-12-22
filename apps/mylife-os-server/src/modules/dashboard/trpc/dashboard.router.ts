import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getDashboardValidation } from "@/server/packages/schema/dashboard";
import { tRPCDashboardController as Controller } from "./dashboard.controller";

// Input schema: English messages by default; the client shows its own localized errors.
const { zodValidationDashboardSummary } = getDashboardValidation();

export const tRPCDashboardRouter = router({
    summary: protectedProcedure
        .input(zodValidationDashboardSummary)
        .query(({ ctx, input }) => Controller.summary(ctx, input)),
});
