import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { tRPCFinanceOverviewController as Controller } from "./overview.controller";

export const tRPCFinanceOverviewRouter = router({
    summary: protectedProcedure.query(({ ctx }) => Controller.summary(ctx)),
});
