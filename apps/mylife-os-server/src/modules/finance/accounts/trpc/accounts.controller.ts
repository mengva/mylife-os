import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationCreateAccount,
    ZodValidationCreateTransfer,
    ZodValidationDeleteAccount,
    ZodValidationDeleteTransfer,
    ZodValidationListAccounts,
    ZodValidationListTransfers,
    ZodValidationUpdateAccount,
} from "@/server/packages/schema/finance";
import { financeSuccess, runFinance, toFinanceActor } from "../../finance.utils";
import { FinanceAccountsServices as Services } from "../accounts.services";

export class tRPCFinanceAccountsController {
    static list(ctx: MyContext, input: ZodValidationListAccounts) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.list(actor, input));
    }

    static create(ctx: MyContext, input: ZodValidationCreateAccount) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "accountCreated", await Services.create(actor, input)));
    }

    static update(ctx: MyContext, input: ZodValidationUpdateAccount) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "accountUpdated", await Services.update(actor, input)));
    }

    static remove(ctx: MyContext, input: ZodValidationDeleteAccount) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "accountDeleted", await Services.remove(actor, input)));
    }

    static listTransfers(ctx: MyContext, input: ZodValidationListTransfers) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.listTransfers(actor, input));
    }

    static createTransfer(ctx: MyContext, input: ZodValidationCreateTransfer) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () =>
            financeSuccess(actor, "transferCreated", await Services.createTransfer(actor, input))
        );
    }

    static removeTransfer(ctx: MyContext, input: ZodValidationDeleteTransfer) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () =>
            financeSuccess(actor, "transferDeleted", await Services.removeTransfer(actor, input))
        );
    }
}
