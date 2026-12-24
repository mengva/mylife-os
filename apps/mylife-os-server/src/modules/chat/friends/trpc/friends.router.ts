import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getChatFriendsValidation } from "@workspace/shared/schema/chat";
import { tRPCChatFriendsController as Controller } from "./friends.controller";

const {
    zodValidationSearchFriends,
    zodValidationSendFriendRequest,
    zodValidationRespondFriendRequest,
    zodValidationCancelFriendRequest,
    zodValidationMarkAcceptancesSeen,
    zodValidationRemoveFriend,
    zodValidationBlockUser,
    zodValidationUnblockUser,
} = getChatFriendsValidation();

export const tRPCChatFriendsRouter = router({
    overview: protectedProcedure.query(({ ctx }) => Controller.overview(ctx)),
    search: protectedProcedure.input(zodValidationSearchFriends).query(({ ctx, input }) => Controller.search(ctx, input)),
    sendRequest: protectedProcedure
        .input(zodValidationSendFriendRequest)
        .mutation(({ ctx, input }) => Controller.sendRequest(ctx, input)),
    respond: protectedProcedure
        .input(zodValidationRespondFriendRequest)
        .mutation(({ ctx, input }) => Controller.respond(ctx, input)),
    cancel: protectedProcedure
        .input(zodValidationCancelFriendRequest)
        .mutation(({ ctx, input }) => Controller.cancel(ctx, input)),
    markAcceptancesSeen: protectedProcedure
        .input(zodValidationMarkAcceptancesSeen)
        .mutation(({ ctx, input }) => Controller.markAcceptancesSeen(ctx, input)),
    remove: protectedProcedure.input(zodValidationRemoveFriend).mutation(({ ctx, input }) => Controller.remove(ctx, input)),
    block: protectedProcedure.input(zodValidationBlockUser).mutation(({ ctx, input }) => Controller.block(ctx, input)),
    unblock: protectedProcedure.input(zodValidationUnblockUser).mutation(({ ctx, input }) => Controller.unblock(ctx, input)),
});
