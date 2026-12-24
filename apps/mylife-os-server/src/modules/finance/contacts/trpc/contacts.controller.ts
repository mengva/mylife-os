import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationCreateContact,
    ZodValidationDeleteContact,
    ZodValidationGetContact,
    ZodValidationListContacts,
    ZodValidationSetContactAvatar,
    ZodValidationUpdateContact,
} from "@workspace/shared/schema/finance";
import { financeSuccess, runFinance, toFinanceActor } from "../../finance.utils";
import { FinanceContactsServices as Services } from "../contacts.services";

export class tRPCFinanceContactsController {
    static list(ctx: MyContext, input: ZodValidationListContacts) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.list(actor, input));
    }

    static get(ctx: MyContext, input: ZodValidationGetContact) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, () => Services.get(actor, input));
    }

    static create(ctx: MyContext, input: ZodValidationCreateContact) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "contactCreated", await Services.create(actor, input)));
    }

    static update(ctx: MyContext, input: ZodValidationUpdateContact) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "contactUpdated", await Services.update(actor, input)));
    }

    static remove(ctx: MyContext, input: ZodValidationDeleteContact) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () => financeSuccess(actor, "contactDeleted", await Services.remove(actor, input)));
    }

    static setAvatar(ctx: MyContext, input: ZodValidationSetContactAvatar) {
        const actor = toFinanceActor(ctx);
        return runFinance(actor, async () =>
            financeSuccess(actor, input.assetId ? "contactPhotoUpdated" : "contactPhotoRemoved", await Services.setAvatar(actor, input))
        );
    }
}
