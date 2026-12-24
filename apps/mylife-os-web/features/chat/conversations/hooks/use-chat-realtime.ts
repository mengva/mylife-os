"use client"

import trpc from "@/lib/trpc/client"
import { useRealtimeConnection, useRealtimeEvent } from "@/lib/realtime"
import { CHAT_SERVER_EVENTS } from "@workspace/shared/schema/chat"
import type {
  ChatMessage,
  MessageDeletedEventDto,
  MessageReactionEventDto,
  MessageReadEventDto,
  PresenceEventDto,
} from "../conversations.types"
import { getOpenConversationId } from "../conversations.links"
import { useChatCache } from "./use-chat-cache"

/**
 * Keeps the chat WebSocket open and applies server events to the query cache.
 * Mounted ONCE, in the top bar, so chat data stays current on every page. A second copy
 * would count each new message twice; pages read the connection with useRealtimeStatus.
 *
 * `onNewMessage` runs for messages from others, except in the conversation on screen.
 */
export function useChatRealtime(onNewMessage: (message: ChatMessage) => void): void {
  const cache = useChatCache()
  const ticket = trpc.app.chat.conversations.wsTicket.useMutation()

  useRealtimeConnection(
    async () => (await ticket.mutateAsync()).ticket,
    // Events sent while the socket was down are lost: reload chat data.
    () => void cache.invalidateAll()
  )

  useRealtimeEvent<ChatMessage>(CHAT_SERVER_EVENTS.MESSAGE_NEW, (message) => {
    const isOpen =
      getOpenConversationId(window.location) === message.conversationId && document.visibilityState === "visible"
    cache.addMessage(message, isOpen)
    if (!message.isMine && !isOpen) onNewMessage(message)
  })
  useRealtimeEvent<MessageDeletedEventDto>(CHAT_SERVER_EVENTS.MESSAGE_DELETED, cache.deleteMessage)
  useRealtimeEvent<MessageReactionEventDto>(CHAT_SERVER_EVENTS.MESSAGE_REACTION, cache.setReactions)
  useRealtimeEvent<MessageReadEventDto>(CHAT_SERVER_EVENTS.MESSAGE_READ, cache.markRead)
  useRealtimeEvent<PresenceEventDto>(CHAT_SERVER_EVENTS.PRESENCE, cache.setPresence)
  useRealtimeEvent(CHAT_SERVER_EVENTS.FRIENDS_CHANGED, () => cache.invalidateFriends())
}
