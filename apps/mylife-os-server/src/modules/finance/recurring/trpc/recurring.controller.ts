import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationCreateRecurring,
    ZodValidationDeleteRecurring,
    ZodValidationListRecurring,
    ZodValidationListRecurringHistory,
    ZodValidationRecordRecurring,
    ZodValidationRecordRecurringAgain,
    ZodValidationSkipRecurring,
    ZodValidationUpdateRecurring,
} from "@workspace/shared/schema/finance";
import { financeSuccess, runFinance, toFinanceActor } from "../../finance.utils";
import { FinanceRecurringServices as Services } from "../recurring.services";

export class tRPCFinanceRecurringController {
    static list(ctx: MyContext, input: ZodValidationListRecurring) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.list(actor, input));
    }

    static create(ctx: MyContext, input: ZodValidationCreateRecurring) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "recurringCreated", await Services.create(actor, input)));
    }

    static update(ctx: MyContext, input: ZodValidationUpdateRecurring) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "recurringUpdated", await Services.update(actor, input)));
    }

    static remove(ctx: MyContext, input: ZodValidationDeleteRecurring) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "recurringDeleted", await Services.remove(actor, input)));
    }

    static record(ctx: MyContext, input: ZodValidationRecordRecurring) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "recurringRecorded", await Services.record(actor, input)));
    }

    static skip(ctx: MyContext, input: ZodValidationSkipRecurring) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "recurringSkipped", await Services.skip(actor, input)));
    }

    static history(ctx: MyContext, input: ZodValidationListRecurringHistory) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.history(actor, input));
    }

    static recordAgain(ctx: MyContext, input: ZodValidationRecordRecurringAgain) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "recurringRecorded", await Services.recordAgain(actor, input)));
    }
}
