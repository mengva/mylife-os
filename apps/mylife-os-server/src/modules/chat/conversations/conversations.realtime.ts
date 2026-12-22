import {
    CHAT_CLIENT_EVENTS,
    CHAT_SERVER_EVENTS,
    zodValidationChatTyping,
} from "@/server/packages/schema/chat";
import type { WsIdentity } from "@/server/utils/util.wsTicket";
import { isUserOnline, sendToUsers } from "@/server/utils/util.wsRegistry";
import { ChatFriendsServices } from "../friends/friends.services";
import { ChatConversationsRepository as Repo } from "./conversations.repository";
import type { PresenceEventDto, TypingEventDto } from "./conversations.type";

// WebSocket side of chat: typing indicators and online presence.
// Nothing here is saved to the database.

/** Participants per conversation, cached briefly so typing events do not query the DB each time. */
const MEMBERS_CACHE_TTL_MS = 30_000;
const membersCache = new Map<string, { ids: string[]; expiresAt: number }>();

const getParticipantIds = async (conversationId: string): Promise<string[]> => {
    const cached = membersCache.get(conversationId);
    if (cached && cached.expiresAt > Date.now()) return cached.ids;
    const ids = await Repo.findActiveParticipantIds(conversationId);
    membersCache.set(conversationId, { ids, expiresAt: Date.now() + MEMBERS_CACHE_TTL_MS });
    if (membersCache.size > 5_000) {
        for (const [key, value] of membersCache) {
            if (value.expiresAt <= Date.now()) membersCache.delete(key);
        }
    }
    return ids;
};

/**
 * Handles one chat message from a client socket. Returns true when the message was a
 * chat event (handled or rejected), false when it belongs to someone else.
 * Client input is untrusted: it is validated and the sender must be a participant.
 */
export const handleChatSocketMessage = async (
    identity: WsIdentity,
    message: { type?: unknown; data?: unknown }
): Promise<boolean> => {
    if (message.type !== CHAT_CLIENT_EVENTS.TYPING) return false;

    const parsed = zodValidationChatTyping.safeParse(message.data);
    if (!parsed.success) return true;

    const ids = await getParticipantIds(parsed.data.conversationId);
    if (!ids.includes(identity.userId)) return true;

    const event: TypingEventDto = {
        conversationId: parsed.data.conversationId,
        userId: identity.userId,
        isTyping: parsed.data.isTyping,
    };
    sendToUsers(ids.filter((id) => id !== identity.userId), CHAT_SERVER_EVENTS.TYPING, event);
    return true;
};

/** Tells the user's friends that they came online or went offline. */
export const broadcastPresence = async (userId: string, isOnline: boolean): Promise<void> => {
    // Another socket of the same user may still be open (several tabs or devices).
    if (!isOnline && isUserOnline(userId)) return;
    const friendIds = await ChatFriendsServices.findFriendIds(userId);
    const event: PresenceEventDto = { userId, isOnline };
    sendToUsers(friendIds, CHAT_SERVER_EVENTS.PRESENCE, event);
};
