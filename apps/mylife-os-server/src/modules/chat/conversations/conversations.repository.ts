import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import { MediaServices } from "@/server/modules/media/media.services";
import type { ChatFile } from "@/server/modules/media/media.type";
import { VISUAL_FILE_SELECT } from "@/server/modules/media/media.utils";
import { CHAT_USER_SELECT } from "../chat.utils";

const REACTION_SELECT = { userId: true, emoji: true } satisfies Prisma.MessageReactionSelect;
const REACTION_ORDER = [{ createdAt: "asc" }, { userId: "asc" }] satisfies Prisma.MessageReactionOrderByWithRelationInput[];

export type ReactionRow = Prisma.MessageReactionGetPayload<{ select: typeof REACTION_SELECT }>;

export const MESSAGE_SELECT = {
    id: true,
    conversationId: true,
    senderId: true,
    type: true,
    content: true,
    clientMessageId: true,
    createdAt: true,
    editedAt: true,
    deletedAt: true,
    replyTo: { select: { id: true, senderId: true, type: true, content: true, deletedAt: true } },
    attachments: { select: { asset: { select: VISUAL_FILE_SELECT } }, orderBy: { position: "asc" } },
    reactions: { select: REACTION_SELECT, orderBy: REACTION_ORDER },
} satisfies Prisma.MessageSelect;

export type MessageRow = Prisma.MessageGetPayload<{ select: typeof MESSAGE_SELECT }>;

const CONVERSATION_SELECT = {
    id: true,
    type: true,
    title: true,
    // Group photo; a direct conversation shows the other person's avatar instead.
    avatarAsset: { select: { storageKey: true } },
    lastMessageAt: true,
    participants: {
        where: { leftAt: null },
        select: { userId: true, lastReadAt: true, user: { select: CHAT_USER_SELECT } },
    },
    messages: { select: MESSAGE_SELECT, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 1 },
} satisfies Prisma.ConversationSelect;

export type ConversationRow = Prisma.ConversationGetPayload<{ select: typeof CONVERSATION_SELECT }>;

export class ChatConversationsRepository {
    /** Conversations the user is still in, most recent activity first. */
    static findManyForUser(userId: string) {
        return prisma.conversation.findMany({
            where: { participants: { some: { userId, leftAt: null } } },
            select: CONVERSATION_SELECT,
            orderBy: [{ lastMessageAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
        });
    }

    static findForUser(conversationId: string, userId: string) {
        return prisma.conversation.findFirst({
            where: { id: conversationId, participants: { some: { userId, leftAt: null } } },
            select: CONVERSATION_SELECT,
        });
    }

    static findByDirectKey(directKey: string) {
        return prisma.conversation.findUnique({ where: { directKey }, select: { id: true } });
    }

    static createDirect(directKey: string, creatorId: string, otherId: string) {
        return prisma.conversation.create({
            data: {
                type: "DIRECT",
                directKey,
                createdById: creatorId,
                participants: {
                    create: [
                        { userId: creatorId, role: "MEMBER" },
                        { userId: otherId, role: "MEMBER" },
                    ],
                },
            },
            select: { id: true },
        });
    }

    /** The active participant row, or null when the user is not (or no longer) in the conversation. */
    static findParticipant(conversationId: string, userId: string) {
        return prisma.conversationParticipant.findFirst({
            where: { conversationId, userId, leftAt: null },
            select: { conversationId: true, userId: true, lastReadAt: true, conversation: { select: { type: true } } },
        });
    }

    static findActiveParticipantIds(conversationId: string) {
        return prisma.conversationParticipant
            .findMany({ where: { conversationId, leftAt: null }, select: { userId: true } })
            .then((rows) => rows.map((r) => r.userId));
    }

    static countUnread(conversationId: string, userId: string, lastReadAt: Date | null) {
        return prisma.message.count({
            where: {
                conversationId,
                deletedAt: null,
                NOT: { senderId: userId },
                ...(lastReadAt ? { createdAt: { gt: lastReadAt } } : {}),
            },
        });
    }

    // ---------------------------------------------------------------- messages

    /** Newest first, `take + 1` rows so the caller can tell whether more exist. */
    static findMessages(conversationId: string, take: number, cursor?: string) {
        return prisma.message.findMany({
            where: { conversationId },
            select: MESSAGE_SELECT,
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: take + 1,
            ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        });
    }

    static findMessage(messageId: string) {
        return prisma.message.findUnique({ where: { id: messageId }, select: MESSAGE_SELECT });
    }

    static findMessageByClientId(senderId: string, clientMessageId: string) {
        return prisma.message.findUnique({
            where: { senderId_clientMessageId: { senderId, clientMessageId } },
            select: MESSAGE_SELECT,
        });
    }

    /** Saves the message with its files, moves the conversation to the top and marks it read for the sender. */
    static createMessage(data: {
        conversationId: string;
        senderId: string;
        content: string;
        clientMessageId: string;
        replyToId?: string;
        files: ChatFile[];
    }) {
        return prisma.$transaction(async (tx) => {
            await MediaServices.confirmChatFiles(data.senderId, data.files, tx);
            const message = await tx.message.create({
                data: {
                    conversationId: data.conversationId,
                    senderId: data.senderId,
                    type: data.files[0]?.kind ?? "TEXT",
                    content: data.content || null,
                    clientMessageId: data.clientMessageId,
                    replyToId: data.replyToId ?? null,
                    attachments: { create: data.files.map(({ assetId, source }, position) => ({ assetId, source, position })) },
                },
                select: MESSAGE_SELECT,
            });
            await tx.conversation.update({
                where: { id: data.conversationId },
                data: { lastMessageAt: message.createdAt },
            });
            await tx.conversationParticipant.update({
                where: { conversationId_userId: { conversationId: data.conversationId, userId: data.senderId } },
                data: { lastReadAt: message.createdAt, lastReadMessageId: message.id },
            });
            return message;
        });
    }

    /** Its files leave the message too: one that nothing else uses is removed from storage later (MediaServices.purge). */
    static softDeleteMessage(messageId: string) {
        return prisma.message.update({
            where: { id: messageId },
            data: { deletedAt: new Date(), content: null, attachments: { deleteMany: {} } },
            select: { id: true, conversationId: true },
        });
    }

    /**
     * Replaces the user's reaction (null removes it) and returns all reactions of the message,
     * or null when the message was deleted meanwhile.
     */
    static setReaction(messageId: string, userId: string, emoji: string | null): Promise<ReactionRow[] | null> {
        return prisma.$transaction(async (tx) => {
            // Changes nothing, but locks the message row: two reactions sent at once (e.g. from two
            // devices) run one after the other, so a user never ends up with two.
            const { count } = await tx.message.updateMany({
                where: { id: messageId, deletedAt: null },
                data: { deletedAt: null },
            });
            if (count === 0) return null;

            await tx.messageReaction.deleteMany({
                where: { messageId, userId, ...(emoji ? { emoji: { not: emoji } } : {}) },
            });
            if (emoji) {
                await tx.messageReaction.upsert({
                    where: { messageId_userId_emoji: { messageId, userId, emoji } },
                    create: { messageId, userId, emoji },
                    update: {},
                });
            }
            return tx.messageReaction.findMany({ where: { messageId }, select: REACTION_SELECT, orderBy: REACTION_ORDER });
        });
    }

    /** Moves the read marker forward only (never back to an older message). */
    static markRead(conversationId: string, userId: string, messageId: string, readAt: Date) {
        return prisma.conversationParticipant.updateMany({
            where: {
                conversationId,
                userId,
                leftAt: null,
                OR: [{ lastReadAt: null }, { lastReadAt: { lt: readAt } }],
            },
            data: { lastReadAt: readAt, lastReadMessageId: messageId },
        });
    }
}
