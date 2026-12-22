import type { FriendRelation } from "@/server/packages/schema/chat";
import type { ChatUserDto } from "../chat.utils";

export interface FriendDto {
    friendshipId: string;
    user: ChatUserDto;
    since: string;
}

export interface FriendRequestDto {
    friendshipId: string;
    user: ChatUserDto;
    createdAt: string;
}

export interface FriendsOverviewDto {
    friends: FriendDto[];
    incoming: FriendRequestDto[];
    outgoing: FriendRequestDto[];
    blocked: ChatUserDto[];
}

export interface FriendSearchResultDto {
    user: ChatUserDto;
    relation: FriendRelation;
    /** Set when relation is REQUEST_SENT or REQUEST_RECEIVED, so the UI can cancel or answer it. */
    friendshipId: string | null;
}
