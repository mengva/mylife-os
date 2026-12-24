import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getFriendsValidation } from "./friends.variables";

export const getChatFriendsValidation = (locale?: Locale) => {
    const { zodValidationFriendSearchQuery, zodValidationFriendRequestAction, zodValidationFriendshipIds } = getFriendsValidation(locale);
    const { zodValidationUserId, zodValidationFriendshipId } = getUuidValidation(locale);

    return {
        zodValidationSearchFriends: z.object({
            query: zodValidationFriendSearchQuery,
        }),
        zodValidationSendFriendRequest: z.object({
            userId: zodValidationUserId,
        }),
        zodValidationRespondFriendRequest: z.object({
            friendshipId: zodValidationFriendshipId,
            action: zodValidationFriendRequestAction,
        }),
        zodValidationCancelFriendRequest: z.object({
            friendshipId: zodValidationFriendshipId,
        }),
        zodValidationMarkAcceptancesSeen: z.object({
            friendshipIds: zodValidationFriendshipIds,
        }),
        zodValidationRemoveFriend: z.object({
            userId: zodValidationUserId,
        }),
        zodValidationBlockUser: z.object({
            userId: zodValidationUserId,
        }),
        zodValidationUnblockUser: z.object({
            userId: zodValidationUserId,
        }),
    };
};

const defaults = getChatFriendsValidation("en");

export const zodValidationSearchFriends = defaults.zodValidationSearchFriends;
export const zodValidationSendFriendRequest = defaults.zodValidationSendFriendRequest;
export const zodValidationRespondFriendRequest = defaults.zodValidationRespondFriendRequest;
export const zodValidationCancelFriendRequest = defaults.zodValidationCancelFriendRequest;
export const zodValidationMarkAcceptancesSeen = defaults.zodValidationMarkAcceptancesSeen;
export const zodValidationRemoveFriend = defaults.zodValidationRemoveFriend;
export const zodValidationBlockUser = defaults.zodValidationBlockUser;
export const zodValidationUnblockUser = defaults.zodValidationUnblockUser;

export type ZodValidationSearchFriends = z.infer<typeof zodValidationSearchFriends>;
export type ZodValidationSendFriendRequest = z.infer<typeof zodValidationSendFriendRequest>;
export type ZodValidationRespondFriendRequest = z.infer<typeof zodValidationRespondFriendRequest>;
export type ZodValidationCancelFriendRequest = z.infer<typeof zodValidationCancelFriendRequest>;
export type ZodValidationMarkAcceptancesSeen = z.infer<typeof zodValidationMarkAcceptancesSeen>;
export type ZodValidationRemoveFriend = z.infer<typeof zodValidationRemoveFriend>;
export type ZodValidationBlockUser = z.infer<typeof zodValidationBlockUser>;
export type ZodValidationUnblockUser = z.infer<typeof zodValidationUnblockUser>;
