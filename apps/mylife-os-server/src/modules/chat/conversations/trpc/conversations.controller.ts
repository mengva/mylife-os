import { TRPCError } from "@trpc/server";
import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationDeleteMessage,
    ZodValidationGetConversation,
    ZodValidationListMessages,
    ZodValidationMarkConversationRead,
    ZodValidationOpenDirectConversation,
    ZodValidationReactToMessage,
    ZodValidationSendMessage,
} from "@workspace/shared/schema/chat";
import { issueWsTicket } from "@/server/utils/util.wsTicket";
import { chatSuccess, runChat, toChatActor } from "../../chat.utils";
import { ChatConversationsServices as Services } from "../conversations.services";

export class tRPCChatConversationsController {
    static list(ctx: MyContext) {
        const actor = toChatActor(ctx);
        return runChat(actor, () => Services.list(actor));
    }

    static get(ctx: MyContext, input: ZodValidationGetConversation) {
        const actor = toChatActor(ctx);
        return runChat(actor, () => Services.get(actor, input));
    }

    static openDirect(ctx: MyContext, input: ZodValidationOpenDirectConversation) {
        const actor = toChatActor(ctx);
        return runChat(actor, () => Services.openDirect(actor, input));
    }

    static listMessages(ctx: MyContext, input: ZodValidationListMessages) {
        const actor = toChatActor(ctx);
        return runChat(actor, () => Services.listMessages(actor, input));
    }

    static sendMessage(ctx: MyContext, input: ZodValidationSendMessage) {
        const actor = toChatActor(ctx);
        return runChat(actor, () => Services.sendMessage(actor, input));
    }

    static markRead(ctx: MyContext, input: ZodValidationMarkConversationRead) {
        const actor = toChatActor(ctx);
        return runChat(actor, () => Services.markRead(actor, input));
    }

    static reactToMessage(ctx: MyContext, input: ZodValidationReactToMessage) {
        const actor = toChatActor(ctx);
        return runChat(actor, () => Services.reactToMessage(actor, input));
    }

    static deleteMessage(ctx: MyContext, input: ZodValidationDeleteMessage) {
        const actor = toChatActor(ctx);
        return runChat(actor, async () => chatSuccess(actor, "messageDeleted", await Services.deleteMessage(actor, input)));
    }

    /** One-time ticket (30 s) for opening the WebSocket; see util.wsTicket. */
    static wsTicket(ctx: MyContext) {
        const actor = toChatActor(ctx);
        return runChat(actor, async () => {
            const deviceId = ctx.userInfo.deviceId;
            if (!deviceId) throw new TRPCError({ code: "UNAUTHORIZED" });
            const ticket = await issueWsTicket({ userId: actor.userId, deviceId });
            return { ticket, userId: actor.userId };
        });
    }
}
