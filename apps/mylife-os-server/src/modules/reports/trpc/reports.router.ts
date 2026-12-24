import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getReportsValidation } from "@workspace/shared/schema/reports";
import { tRPCReportsController as Controller } from "./reports.controller";

// Input schema: English messages by default; the client shows its own localized errors.
const { zodValidationReportSummary } = getReportsValidation();

export const tRPCReportsRouter = router({
    summary: protectedProcedure
        .input(zodValidationReportSummary)
        .query(({ ctx, input }) => Controller.summary(ctx, input)),
});
