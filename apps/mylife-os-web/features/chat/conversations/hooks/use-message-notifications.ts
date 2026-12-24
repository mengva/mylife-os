"use client"

import trpc from "@/lib/trpc/client"
import type { ChatMessage, Conversation } from "../conversations.types"
import { useChatRealtime } from "./use-chat-realtime"
import { useConversations } from "./use-conversations"

/**
 * Conversations with unread messages, live on every page (mounted once, in the top bar).
 * `onNewMessage` runs for each message from someone else that is not already on screen.
 */
export function useMessageNotifications(onNewMessage: (message: ChatMessage, conversation: Conversation) => void) {
  const utils = trpc.useUtils()
  const { conversations, isError, refetch } = useConversations()

  useChatRealtime((message) => {
    const { conversationId } = message
    const known = conversations.find((c) => c.id === conversationId)
    if (known) return onNewMessage(message, known)
    // First message of a new conversation: it is not in the list yet.
    utils.app.chat.conversations.get
      .fetch({ conversationId })
      .then((conversation) => onNewMessage(message, conversation))
      // The bell still shows it once the list has loaded.
      .catch(() => undefined)
  })

  return { unread: conversations.filter((c) => c.unreadCount > 0), isError, refetch }
}
