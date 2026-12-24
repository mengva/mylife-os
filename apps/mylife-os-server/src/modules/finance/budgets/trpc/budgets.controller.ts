import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationDeleteCategoryBudget,
    ZodValidationGetBudget,
    ZodValidationSetCategoryBudget,
    ZodValidationUpsertBudget,
} from "@workspace/shared/schema/finance";
import { financeSuccess, runFinance, toFinanceActor } from "../../finance.utils";
import { FinanceBudgetsServices as Services } from "../budgets.services";

export class tRPCFinanceBudgetsController {
    static get(ctx: MyContext, input: ZodValidationGetBudget) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.get(actor, input));
    }

    static upsert(ctx: MyContext, input: ZodValidationUpsertBudget) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "budgetSaved", await Services.upsert(actor, input)));
    }

    static setCategoryBudget(ctx: MyContext, input: ZodValidationSetCategoryBudget) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () =>
            financeSuccess(actor, "categoryBudgetSaved", await Services.setCategoryBudget(actor, input))
        );
    }

    static deleteCategoryBudget(ctx: MyContext, input: ZodValidationDeleteCategoryBudget) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () =>
            financeSuccess(actor, "categoryBudgetDeleted", await Services.deleteCategoryBudget(actor, input))
        );
    }
}
