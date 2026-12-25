import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getFinanceOverviewValidation } from "@workspace/shared/schema/finance";
import { tRPCFinanceOverviewController as Controller } from "./overview.controller";

// Input schema: English messages by default; the client shows its own localized errors.
const { zodValidationFinanceOverview } = getFinanceOverviewValidation();

export const tRPCFinanceOverviewRouter = router({
    summary: protectedProcedure
        .input(zodValidationFinanceOverview)
        .query(({ ctx, input }) => Controller.summary(ctx, input)),
});
