import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationAddDebtPayment,
    ZodValidationCreateDebt,
    ZodValidationDeleteDebt,
    ZodValidationDeleteDebtPayment,
    ZodValidationGetDebt,
    ZodValidationListDebts,
    ZodValidationUpdateDebt,
} from "@/server/packages/schema/finance";
import { financeSuccess, runFinance, toFinanceActor } from "../../finance.utils";
import { FinanceDebtsServices as Services } from "../debts.services";

export class tRPCFinanceDebtsController {
    static list(ctx: MyContext, input: ZodValidationListDebts) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.list(actor, input));
    }

    static get(ctx: MyContext, input: ZodValidationGetDebt) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.get(actor, input));
    }

    static create(ctx: MyContext, input: ZodValidationCreateDebt) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "debtCreated", await Services.create(actor, input)));
    }

    static update(ctx: MyContext, input: ZodValidationUpdateDebt) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "debtUpdated", await Services.update(actor, input)));
    }

    static remove(ctx: MyContext, input: ZodValidationDeleteDebt) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "debtDeleted", await Services.remove(actor, input)));
    }

    static addPayment(ctx: MyContext, input: ZodValidationAddDebtPayment) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "paymentAdded", await Services.addPayment(actor, input)));
    }

    static removePayment(ctx: MyContext, input: ZodValidationDeleteDebtPayment) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "paymentDeleted", await Services.removePayment(actor, input)));
    }
}
