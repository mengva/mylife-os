import type { MyContext } from "@/server/server/trpc/trpc.context";
import type { ZodValidationFinanceOverview } from "@workspace/shared/schema/finance";
import { runFinance, toFinanceActor } from "../../finance.utils";
import { FinanceOverviewServices as Services } from "../overview.services";

export class tRPCFinanceOverviewController {
    static summary(ctx: MyContext, input: ZodValidationFinanceOverview) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.summary(actor, input));
    }
}
