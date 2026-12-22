import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationCreateCategory,
    ZodValidationDeleteCategory,
    ZodValidationListCategories,
    ZodValidationUpdateCategory,
} from "@/server/packages/schema/finance";
import { financeSuccess, runFinance, toFinanceActor } from "../../finance.utils";
import { FinanceCategoriesServices as Services } from "../categories.services";

export class tRPCFinanceCategoriesController {
    static list(ctx: MyContext, input: ZodValidationListCategories) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.list(actor, input));
    }

    static create(ctx: MyContext, input: ZodValidationCreateCategory) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "categoryCreated", await Services.create(actor, input)));
    }

    static update(ctx: MyContext, input: ZodValidationUpdateCategory) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "categoryUpdated", await Services.update(actor, input)));
    }

    static remove(ctx: MyContext, input: ZodValidationDeleteCategory) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "categoryDeleted", await Services.remove(actor, input)));
    }
}
