import type { MyContext } from "@/server/server/trpc/trpc.context";
import type { ZodValidationReportSummary } from "@workspace/shared/schema/reports";
import { ReportsServices as Services } from "../reports.services";
import { runReports, toReportsActor } from "../reports.utils";

export class tRPCReportsController {
    static summary(ctx: MyContext, input: ZodValidationReportSummary) {
        const actor = toReportsActor(ctx);
        return runReports(actor, () => Services.summary(actor, input));
    }
}
