import type { ConversationType, MessageType } from "@workspace/shared/schema/chat";
import type { VisualFileDto } from "@/server/modules/media/media.type";
import type { ChatUserDto } from "../chat.utils";

export interface MessageReplyDto {
    id: string;
    senderId: string | null;
    /** What to show when it has files and no text. */
    type: MessageType;
    content: string | null;
    isDeleted: boolean;
}

/** One emoji under a message, as seen by one viewer. */
export interface MessageReactionDto {
    emoji: string;
    count: number;
    /** The viewer reacted with this emoji. */
    isMine: boolean;
}

export interface MessageDto {
    id: string;
    conversationId: string;
    senderId: string | null;
    type: MessageType;
    /** null when the message was deleted, or has files and no text. */
    content: string | null;
    isDeleted: boolean;
    isMine: boolean;
    replyTo: MessageReplyDto | null;
    /** Photos and videos in the order they were sent, with links for this viewer; empty when deleted. */
    attachments: VisualFileDto[];
    /** Oldest reaction first; empty when the message was deleted. */
    reactions: MessageReactionDto[];
    clientMessageId: string;
    createdAt: string;
    editedAt: string | null;
}

export interface ConversationDto {
    id: string;
    type: ConversationType;
    /** Group title, or the other person's name in a direct conversation. */
    title: string;
    avatar: string | null;
    /** The other person (direct conversations only). */
    otherUser: ChatUserDto | null;
    participants: ChatUserDto[];
    lastMessage: MessageDto | null;
    lastMessageAt: string | null;
    unreadCount: number;
    /** When the other person last read the conversation (direct only), for "Seen". */
    otherLastReadAt: string | null;
    /** False when a direct conversation's users are no longer friends or one blocked the other. */
    canSend: boolean;
}

export interface MessagePageDto {
    /** Oldest first. */
    items: MessageDto[];
    hasMore: boolean;
    /** Pass as `cursor` to load older messages. */
    nextCursor: string | null;
}

// ------------------------------------------------------------------ WebSocket payloads

export interface MessageDeletedEventDto {
    conversationId: string;
    messageId: string;
}

/** All reactions of the message after a change (each participant gets their own `isMine`). */
export interface MessageReactionEventDto {
    conversationId: string;
    messageId: string;
    reactions: MessageReactionDto[];
}

export interface MessageReadEventDto {
    conversationId: string;
    userId: string;
    messageId: string;
    readAt: string;
}

export interface TypingEventDto {
    conversationId: string;
    userId: string;
    isTyping: boolean;
}

export interface PresenceEventDto {
    userId: string;
    isOnline: boolean;
}
