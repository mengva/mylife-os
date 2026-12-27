import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationAddTransactionAttachment,
    ZodValidationDeleteTransactionAttachment,
    ZodValidationListTransactionAttachments,
} from "@workspace/shared/schema/finance";
import { financeSuccess, runFinance, toFinanceActor } from "../../finance.utils";
import { FinanceAttachmentsServices as Services } from "../attachments.services";

export class tRPCFinanceAttachmentsController {
    static list(ctx: MyContext, input: ZodValidationListTransactionAttachments) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.list(actor, input));
    }

    static add(ctx: MyContext, input: ZodValidationAddTransactionAttachment) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "attachmentAdded", await Services.add(actor, input)));
    }

    static remove(ctx: MyContext, input: ZodValidationDeleteTransactionAttachment) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "attachmentDeleted", await Services.remove(actor, input)));
    }
}
