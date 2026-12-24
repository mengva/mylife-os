import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getChatConversationsValidation } from "@workspace/shared/schema/chat";
import { tRPCChatConversationsController as Controller } from "./conversations.controller";

const {
    zodValidationGetConversation,
    zodValidationOpenDirectConversation,
    zodValidationListMessages,
    zodValidationSendMessage,
    zodValidationMarkConversationRead,
    zodValidationReactToMessage,
    zodValidationDeleteMessage,
} = getChatConversationsValidation();

export const tRPCChatConversationsRouter = router({
    list: protectedProcedure.query(({ ctx }) => Controller.list(ctx)),
    get: protectedProcedure.input(zodValidationGetConversation).query(({ ctx, input }) => Controller.get(ctx, input)),
    openDirect: protectedProcedure
        .input(zodValidationOpenDirectConversation)
        .mutation(({ ctx, input }) => Controller.openDirect(ctx, input)),
    listMessages: protectedProcedure
        .input(zodValidationListMessages)
        .query(({ ctx, input }) => Controller.listMessages(ctx, input)),
    sendMessage: protectedProcedure
        .input(zodValidationSendMessage)
        .mutation(({ ctx, input }) => Controller.sendMessage(ctx, input)),
    markRead: protectedProcedure
        .input(zodValidationMarkConversationRead)
        .mutation(({ ctx, input }) => Controller.markRead(ctx, input)),
    reactToMessage: protectedProcedure
        .input(zodValidationReactToMessage)
        .mutation(({ ctx, input }) => Controller.reactToMessage(ctx, input)),
    deleteMessage: protectedProcedure
        .input(zodValidationDeleteMessage)
        .mutation(({ ctx, input }) => Controller.deleteMessage(ctx, input)),
    wsTicket: protectedProcedure.mutation(({ ctx }) => Controller.wsTicket(ctx)),
});
