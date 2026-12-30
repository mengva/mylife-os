import {
    CHAT_SERVER_EVENTS,
    type ZodValidationDeleteMessage,
    type ZodValidationGetConversation,
    type ZodValidationListMessages,
    type ZodValidationMarkConversationRead,
    type ZodValidationOpenDirectConversation,
    type ZodValidationReactToMessage,
    type ZodValidationSendMessage,
} from "@workspace/shared/schema/chat";
import { sendToUser, sendToUsers } from "@/server/utils/util.wsRegistry";
import { CHAT_AVATAR_SIZE, toAvatarUrl } from "@/server/modules/media/media.avatar";
import { MediaServices } from "@/server/modules/media/media.services";
import { toVisualFileDto } from "@/server/modules/media/media.utils";
import { chatError, toChatUserDto, toDirectKey, type ChatActor } from "../chat.utils";
import { ChatFriendsServices } from "../friends/friends.services";
import { ChatConversationsRepository as Repo, type ConversationRow, type MessageRow, type ReactionRow } from "./conversations.repository";
import type {
    ConversationDto,
    MessageDeletedEventDto,
    MessageDto,
    MessagePageDto,
    MessageReactionDto,
    MessageReactionEventDto,
    MessageReadEventDto,
} from "./conversations.type";

const isUniqueViolation = (error: unknown): boolean =>
    typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";

/** Groups the reactions by emoji, in the order each emoji was first used. */
export const toReactionDtos = (rows: ReactionRow[], viewerId: string): MessageReactionDto[] => {
    const byEmoji = new Map<string, MessageReactionDto>();
    for (const { emoji, userId } of rows) {
        const reaction = byEmoji.get(emoji) ?? { emoji, count: 0, isMine: false };
        reaction.count += 1;
        reaction.isMine ||= userId === viewerId;
        byEmoji.set(emoji, reaction);
    }
    return [...byEmoji.values()];
};

export const toMessageDto = (row: MessageRow, viewerId: string): MessageDto => ({
    id: row.id,
    conversationId: row.conversationId,
    senderId: row.senderId,
    type: row.type,
    content: row.deletedAt ? null : row.content,
    isDeleted: row.deletedAt !== null,
    isMine: row.senderId === viewerId,
    replyTo: row.replyTo
        ? {
            id: row.replyTo.id,
            senderId: row.replyTo.senderId,
            type: row.replyTo.type,
            content: row.replyTo.deletedAt ? null : row.replyTo.content,
            isDeleted: row.replyTo.deletedAt !== null,
        }
        : null,
    attachments: row.deletedAt ? [] : row.attachments.flatMap(({ asset }) => toVisualFileDto(asset, viewerId) ?? []),
    reactions: row.deletedAt ? [] : toReactionDtos(row.reactions, viewerId),
    clientMessageId: row.clientMessageId,
    createdAt: row.createdAt.toISOString(),
    editedAt: row.editedAt?.toISOString() ?? null,
});

/** Who in the conversation is a friend of the viewer. Only friends see that someone is online or has read a message. */
const findFriendsIn = async (row: ConversationRow, viewerId: string): Promise<Set<string>> => {
    if (row.type !== "DIRECT") return new Set(await ChatFriendsServices.findFriendIds(viewerId));
    const other = row.participants.find((p) => p.userId !== viewerId);
    return new Set(other && (await ChatFriendsServices.canChat(viewerId, other.userId)) ? [other.userId] : []);
};

const toConversationDto = async (row: ConversationRow, viewerId: string): Promise<ConversationDto> => {
    const me = row.participants.find((p) => p.userId === viewerId);
    const others = row.participants.filter((p) => p.userId !== viewerId);
    const other = row.type === "DIRECT" ? others[0] ?? null : null;
    const [unreadCount, friendIds] = await Promise.all([
        Repo.countUnread(row.id, viewerId, me?.lastReadAt ?? null),
        findFriendsIn(row, viewerId),
    ]);
    const isFriend = other !== null && friendIds.has(other.userId);
    const otherUser = other ? toChatUserDto(other.user, isFriend) : null;

    const lastRow = row.messages[0];
    return {
        id: row.id,
        type: row.type,
        title: row.type === "DIRECT" ? otherUser?.displayName ?? "" : row.title ?? "",
        avatar: row.type === "DIRECT" ? otherUser?.avatar ?? null : toAvatarUrl(row, CHAT_AVATAR_SIZE),
        otherUser,
        participants: row.participants.map((p) => toChatUserDto(p.user, p.userId === viewerId || friendIds.has(p.userId))),
        lastMessage: lastRow ? toMessageDto(lastRow, viewerId) : null,
        lastMessageAt: row.lastMessageAt?.toISOString() ?? null,
        unreadCount,
        otherLastReadAt: isFriend ? other.lastReadAt?.toISOString() ?? null : null,
        canSend: row.type !== "DIRECT" || isFriend,
    };
};

/** Sends a new message to every participant, each with their own `isMine`. */
const broadcastNewMessage = (participantIds: string[], row: MessageRow) => {
    for (const userId of new Set(participantIds)) {
        sendToUser(userId, CHAT_SERVER_EVENTS.MESSAGE_NEW, toMessageDto(row, userId));
    }
};

export class ChatConversationsServices {
    static async list(actor: ChatActor): Promise<ConversationDto[]> {
        const rows = await Repo.findManyForUser(actor.userId);
        // A direct conversation with no messages yet is only shown once someone writes.
        const visible = rows.filter((row) => row.type === "GROUP" || row.messages.length > 0);
        return Promise.all(visible.map((row) => toConversationDto(row, actor.userId)));
    }

    static async get(actor: ChatActor, input: ZodValidationGetConversation): Promise<ConversationDto> {
        const row = await Repo.findForUser(input.conversationId, actor.userId);
        if (!row) return chatError(actor, "conversationNotFound", "NOT_FOUND");
        return toConversationDto(row, actor.userId);
    }

    /** Returns the direct conversation with a friend, creating it the first time. */
    static async openDirect(actor: ChatActor, input: ZodValidationOpenDirectConversation): Promise<ConversationDto> {
        if (input.userId === actor.userId) chatError(actor, "cannotSendMessage", "BAD_REQUEST");
        if (!(await ChatFriendsServices.canChat(actor.userId, input.userId))) {
            chatError(actor, "notFriends", "FORBIDDEN");
        }

        const directKey = toDirectKey(actor.userId, input.userId);
        let conversation = await Repo.findByDirectKey(directKey);
        if (!conversation) {
            try {
                conversation = await Repo.createDirect(directKey, actor.userId, input.userId);
            } catch (error) {
                // Both users opened the chat at the same moment: use the row the other request created.
                if (!isUniqueViolation(error)) throw error;
                conversation = await Repo.findByDirectKey(directKey);
            }
        }
        if (!conversation) return chatError(actor, "conversationNotFound", "NOT_FOUND");

        return ChatConversationsServices.get(actor, { conversationId: conversation.id });
    }

    static async listMessages(actor: ChatActor, input: ZodValidationListMessages): Promise<MessagePageDto> {
        const participant = await Repo.findParticipant(input.conversationId, actor.userId);
        if (!participant) return chatError(actor, "conversationNotFound", "NOT_FOUND");

        if (input.cursor) {
            const cursor = await Repo.findMessage(input.cursor);
            if (!cursor || cursor.conversationId !== input.conversationId) {
                return chatError(actor, "messageNotFound", "NOT_FOUND");
            }
        }

        const rows = await Repo.findMessages(input.conversationId, input.limit, input.cursor);
        const hasMore = rows.length > input.limit;
        const page = hasMore ? rows.slice(0, input.limit) : rows;
        const items = page.map((row) => toMessageDto(row, actor.userId)).reverse();

        return { items, hasMore, nextCursor: hasMore ? items[0]?.id ?? null : null };
    }

    static async sendMessage(actor: ChatActor, input: ZodValidationSendMessage): Promise<MessageDto> {
        // A retry of a message that was already saved returns it unchanged.
        const existing = await Repo.findMessageByClientId(actor.userId, input.clientMessageId);
        if (existing) {
            if (existing.conversationId !== input.conversationId) chatError(actor, "messageNotFound", "CONFLICT");
            return toMessageDto(existing, actor.userId);
        }

        const participant = await Repo.findParticipant(input.conversationId, actor.userId);
        if (!participant) return chatError(actor, "conversationNotFound", "NOT_FOUND");

        const participantIds = await Repo.findActiveParticipantIds(input.conversationId);
        if (participant.conversation.type === "DIRECT") {
            const otherId = participantIds.find((id) => id !== actor.userId);
            if (!otherId || !(await ChatFriendsServices.canChat(actor.userId, otherId))) {
                chatError(actor, "cannotSendMessage", "FORBIDDEN");
            }
        }

        if (input.replyToId) {
            const reply = await Repo.findMessage(input.replyToId);
            if (!reply || reply.conversationId !== input.conversationId) chatError(actor, "replyNotFound", "NOT_FOUND");
        }

        // After the checks above, and before the transaction: it asks storage over the network.
        const files = await MediaServices.prepareChatFiles(actor, input.attachments);

        let row: MessageRow;
        try {
            row = await Repo.createMessage({
                conversationId: input.conversationId,
                senderId: actor.userId,
                content: input.content,
                clientMessageId: input.clientMessageId,
                replyToId: input.replyToId,
                files,
            });
        } catch (error) {
            // Two retries raced: the other one saved it.
            if (!isUniqueViolation(error)) throw error;
            const saved = await Repo.findMessageByClientId(actor.userId, input.clientMessageId);
            if (!saved) throw error;
            return toMessageDto(saved, actor.userId);
        }

        broadcastNewMessage(participantIds, row);
        return toMessageDto(row, actor.userId);
    }

    static async markRead(actor: ChatActor, input: ZodValidationMarkConversationRead): Promise<{ conversationId: string }> {
        const participant = await Repo.findParticipant(input.conversationId, actor.userId);
        if (!participant) return chatError(actor, "conversationNotFound", "NOT_FOUND");

        const message = await Repo.findMessage(input.messageId);
        if (!message || message.conversationId !== input.conversationId) {
            return chatError(actor, "messageNotFound", "NOT_FOUND");
        }

        const { count } = await Repo.markRead(input.conversationId, actor.userId, message.id, message.createdAt);
        if (count > 0) {
            const participantIds = await Repo.findActiveParticipantIds(input.conversationId);
            const otherId = participant.conversation.type === "DIRECT" ? participantIds.find((id) => id !== actor.userId) : undefined;
            // Someone who was removed or blocked is not told. The reader's other devices are.
            const isPrivate = otherId !== undefined && !(await ChatFriendsServices.canChat(actor.userId, otherId));
            const event: MessageReadEventDto = {
                conversationId: input.conversationId,
                userId: actor.userId,
                messageId: message.id,
                readAt: message.createdAt.toISOString(),
            };
            sendToUsers(isPrivate ? [actor.userId] : participantIds, CHAT_SERVER_EVENTS.MESSAGE_READ, event);
        }
        return { conversationId: input.conversationId };
    }

    /** Sets, replaces or removes (null) my reaction. Same access rule as sending a message. */
    static async reactToMessage(actor: ChatActor, input: ZodValidationReactToMessage): Promise<MessageReactionEventDto> {
        const message = await Repo.findMessage(input.messageId);
        if (!message || message.deletedAt) return chatError(actor, "messageNotFound", "NOT_FOUND");

        const { conversationId } = message;
        const participant = await Repo.findParticipant(conversationId, actor.userId);
        // Not a participant: do not reveal that the message exists.
        if (!participant) return chatError(actor, "messageNotFound", "NOT_FOUND");

        const participantIds = await Repo.findActiveParticipantIds(conversationId);
        if (participant.conversation.type === "DIRECT") {
            const otherId = participantIds.find((id) => id !== actor.userId);
            if (!otherId || !(await ChatFriendsServices.canChat(actor.userId, otherId))) {
                chatError(actor, "cannotReact", "FORBIDDEN");
            }
        }

        const rows = await Repo.setReaction(message.id, actor.userId, input.emoji);
        if (!rows) return chatError(actor, "messageNotFound", "NOT_FOUND");

        const eventFor = (userId: string): MessageReactionEventDto => ({
            conversationId,
            messageId: message.id,
            reactions: toReactionDtos(rows, userId),
        });
        for (const userId of new Set(participantIds)) {
            sendToUser(userId, CHAT_SERVER_EVENTS.MESSAGE_REACTION, eventFor(userId));
        }
        return eventFor(actor.userId);
    }

    static async deleteMessage(actor: ChatActor, input: ZodValidationDeleteMessage): Promise<MessageDeletedEventDto> {
        const message = await Repo.findMessage(input.messageId);
        if (!message || message.deletedAt) return chatError(actor, "messageNotFound", "NOT_FOUND");
        if (message.senderId !== actor.userId) return chatError(actor, "cannotDeleteMessage", "FORBIDDEN");

        const participant = await Repo.findParticipant(message.conversationId, actor.userId);
        if (!participant) return chatError(actor, "conversationNotFound", "NOT_FOUND");

        await Repo.softDeleteMessage(message.id);
        const event: MessageDeletedEventDto = { conversationId: message.conversationId, messageId: message.id };
        sendToUsers(await Repo.findActiveParticipantIds(message.conversationId), CHAT_SERVER_EVENTS.MESSAGE_DELETED, event);
        return event;
    }
}
