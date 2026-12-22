import type { MyContext } from "@/server/server/trpc/trpc.context";
import { runFinance, toFinanceActor } from "../../finance.utils";
import { FinanceOverviewServices as Services } from "../overview.services";

export class tRPCFinanceOverviewController {
    static summary(ctx: MyContext) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.summary(actor));
    }
}
