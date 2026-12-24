import type { MyContext } from "@/server/server/trpc/trpc.context";
import type { ZodValidationDashboardSummary } from "@workspace/shared/schema/dashboard";
import { DashboardServices as Services } from "../dashboard.services";
import { runDashboard, toDashboardActor } from "../dashboard.utils";

export class tRPCDashboardController {
    static summary(ctx: MyContext, input: ZodValidationDashboardSummary) {
        const actor = toDashboardActor(ctx);
        return runDashboard(actor, () => Services.summary(actor, input));
    }
}
