"use client"

import { useEffect, useRef } from "react"
import trpc from "@/lib/trpc/client"
import { useRealtimeConnection, useRealtimeEvent, type RealtimeStatus } from "@/lib/realtime"
import { CHAT_SERVER_EVENTS } from "@/server/packages/schema/chat"
import type {
  ChatMessage,
  MessageDeletedEventDto,
  MessageReadEventDto,
  PresenceEventDto,
} from "../conversations.types"
import { useChatCache } from "./use-chat-cache"

/**
 * Opens the chat WebSocket while the page is mounted and applies server events to the
 * query cache. `openConversationId` is the conversation on screen (its new messages
 * are not counted as unread).
 */
export function useChatRealtime(openConversationId: string | null = null): RealtimeStatus {
  const cache = useChatCache()
  const ticket = trpc.app.chat.conversations.wsTicket.useMutation()
  const openRef = useRef(openConversationId)

  useEffect(() => {
    openRef.current = openConversationId
  })

  const status = useRealtimeConnection(
    async () => (await ticket.mutateAsync()).ticket,
    // Events sent while the socket was down are lost: reload chat data.
    () => void cache.invalidateAll()
  )

  useRealtimeEvent<ChatMessage>(CHAT_SERVER_EVENTS.MESSAGE_NEW, (message) => {
    const isOpen = openRef.current === message.conversationId && document.visibilityState === "visible"
    cache.addMessage(message, isOpen)
  })
  useRealtimeEvent<MessageDeletedEventDto>(CHAT_SERVER_EVENTS.MESSAGE_DELETED, cache.deleteMessage)
  useRealtimeEvent<MessageReadEventDto>(CHAT_SERVER_EVENTS.MESSAGE_READ, cache.markRead)
  useRealtimeEvent<PresenceEventDto>(CHAT_SERVER_EVENTS.PRESENCE, (event) => {
    cache.setPresence(event)
    cache.refreshFriendsList()
  })
  useRealtimeEvent(CHAT_SERVER_EVENTS.FRIENDS_CHANGED, () => cache.invalidateFriends())

  return status
}
