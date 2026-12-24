import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationBlockUser,
    ZodValidationCancelFriendRequest,
    ZodValidationMarkAcceptancesSeen,
    ZodValidationRemoveFriend,
    ZodValidationRespondFriendRequest,
    ZodValidationSearchFriends,
    ZodValidationSendFriendRequest,
    ZodValidationUnblockUser,
} from "@workspace/shared/schema/chat";
import { chatSuccess, runChat, toChatActor } from "../../chat.utils";
import { ChatFriendsServices as Services } from "../friends.services";

export class tRPCChatFriendsController {
    static overview(ctx: MyContext) {
        const actor = toChatActor(ctx);
        return runChat(actor, () => Services.overview(actor));
    }

    static search(ctx: MyContext, input: ZodValidationSearchFriends) {
        const actor = toChatActor(ctx);
        return runChat(actor, () => Services.search(actor, input));
    }

    static sendRequest(ctx: MyContext, input: ZodValidationSendFriendRequest) {
        const actor = toChatActor(ctx);
        return runChat(actor, async () => {
            const result = await Services.sendRequest(actor, input);
            return chatSuccess(actor, result.accepted ? "requestAccepted" : "requestSent", result);
        });
    }

    static respond(ctx: MyContext, input: ZodValidationRespondFriendRequest) {
        const actor = toChatActor(ctx);
        return runChat(actor, async () =>
            chatSuccess(actor, input.action === "ACCEPT" ? "requestAccepted" : "requestDeclined", await Services.respond(actor, input))
        );
    }

    static cancel(ctx: MyContext, input: ZodValidationCancelFriendRequest) {
        const actor = toChatActor(ctx);
        return runChat(actor, async () => chatSuccess(actor, "requestCancelled", await Services.cancel(actor, input)));
    }

    static markAcceptancesSeen(ctx: MyContext, input: ZodValidationMarkAcceptancesSeen) {
        const actor = toChatActor(ctx);
        return runChat(actor, () => Services.markAcceptancesSeen(actor, input));
    }

    static remove(ctx: MyContext, input: ZodValidationRemoveFriend) {
        const actor = toChatActor(ctx);
        return runChat(actor, async () => chatSuccess(actor, "friendRemoved", await Services.remove(actor, input)));
    }

    static block(ctx: MyContext, input: ZodValidationBlockUser) {
        const actor = toChatActor(ctx);
        return runChat(actor, async () => chatSuccess(actor, "userBlocked", await Services.block(actor, input)));
    }

    static unblock(ctx: MyContext, input: ZodValidationUnblockUser) {
        const actor = toChatActor(ctx);
        return runChat(actor, async () => chatSuccess(actor, "userUnblocked", await Services.unblock(actor, input)));
    }
}
