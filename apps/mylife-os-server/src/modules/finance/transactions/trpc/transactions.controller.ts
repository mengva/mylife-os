import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationCreateTransaction,
    ZodValidationDeleteTransaction,
    ZodValidationListTransactions,
    ZodValidationUpdateTransaction,
} from "@/server/packages/schema/finance";
import { financeSuccess, runFinance, toFinanceActor } from "../../finance.utils";
import { FinanceTransactionsServices as Services } from "../transactions.services";

export class tRPCFinanceTransactionsController {
    static list(ctx: MyContext, input: ZodValidationListTransactions) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.list(actor, input));
    }

    static create(ctx: MyContext, input: ZodValidationCreateTransaction) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "transactionCreated", await Services.create(actor, input)));
    }

    static update(ctx: MyContext, input: ZodValidationUpdateTransaction) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "transactionUpdated", await Services.update(actor, input)));
    }

    static remove(ctx: MyContext, input: ZodValidationDeleteTransaction) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "transactionDeleted", await Services.remove(actor, input)));
    }
}
