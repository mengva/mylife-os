import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getFinanceContactsValidation } from "@workspace/shared/schema/finance";
import { tRPCFinanceContactsController as Controller } from "./contacts.controller";

const {
    zodValidationListContacts,
    zodValidationGetContact,
    zodValidationCreateContact,
    zodValidationUpdateContact,
    zodValidationDeleteContact,
    zodValidationSetContactAvatar,
} = getFinanceContactsValidation();

export const tRPCFinanceContactsRouter = router({
    list: protectedProcedure.input(zodValidationListContacts).query(({ ctx, input }) => Controller.list(ctx, input)),
    get: protectedProcedure.input(zodValidationGetContact).query(({ ctx, input }) => Controller.get(ctx, input)),
    create: protectedProcedure.input(zodValidationCreateContact).mutation(({ ctx, input }) => Controller.create(ctx, input)),
    update: protectedProcedure.input(zodValidationUpdateContact).mutation(({ ctx, input }) => Controller.update(ctx, input)),
    delete: protectedProcedure.input(zodValidationDeleteContact).mutation(({ ctx, input }) => Controller.remove(ctx, input)),
    setAvatar: protectedProcedure
        .input(zodValidationSetContactAvatar)
        .mutation(({ ctx, input }) => Controller.setAvatar(ctx, input)),
});
