import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationAddSavingsContribution,
    ZodValidationCreateSavingsGoal,
    ZodValidationDeleteSavingsContribution,
    ZodValidationDeleteSavingsGoal,
    ZodValidationGetSavingsGoal,
    ZodValidationListSavingsGoals,
    ZodValidationUpdateSavingsGoal,
} from "@/server/packages/schema/finance";
import { financeSuccess, runFinance, toFinanceActor } from "../../finance.utils";
import { FinanceSavingsServices as Services } from "../savings.services";

export class tRPCFinanceSavingsController {
    static list(ctx: MyContext, input: ZodValidationListSavingsGoals) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.list(actor, input));
    }

    static get(ctx: MyContext, input: ZodValidationGetSavingsGoal) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.get(actor, input));
    }

    static create(ctx: MyContext, input: ZodValidationCreateSavingsGoal) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "savingsGoalCreated", await Services.create(actor, input)));
    }

    static update(ctx: MyContext, input: ZodValidationUpdateSavingsGoal) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "savingsGoalUpdated", await Services.update(actor, input)));
    }

    static remove(ctx: MyContext, input: ZodValidationDeleteSavingsGoal) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "savingsGoalDeleted", await Services.remove(actor, input)));
    }

    static addContribution(ctx: MyContext, input: ZodValidationAddSavingsContribution) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () =>
            financeSuccess(actor, "contributionAdded", await Services.addContribution(actor, input))
        );
    }

    static removeContribution(ctx: MyContext, input: ZodValidationDeleteSavingsContribution) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () =>
            financeSuccess(actor, "contributionDeleted", await Services.removeContribution(actor, input))
        );
    }
}
