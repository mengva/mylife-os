"use client"

import { useMemo } from "react"
import trpc from "@/lib/trpc/client"
import { MESSAGES_PAGE_SIZE } from "../conversations.constants"
import type {
  ChatMessage,
  Conversation,
  MessageDeletedEventDto,
  MessageReactionEventDto,
  MessageReadEventDto,
  PresenceEventDto,
} from "../conversations.types"
import { sortConversations } from "../conversations.utils"

/** Updates the chat query caches in place, so real-time events show without a refetch. */
export function useChatCache() {
  const utils = trpc.useUtils()

  return useMemo(() => {
    const chat = utils.app.chat.conversations
    const messagesKey = (conversationId: string) => ({ conversationId, limit: MESSAGES_PAGE_SIZE })

    /** Applies `update` to one conversation in the list cache and in its `get` cache. */
    const patchConversation = (conversationId: string, update: (c: Conversation) => Conversation): boolean => {
      let found = false
      chat.list.setData(undefined, (list) => {
        if (!list) return list
        return sortConversations(
          list.map((c) => {
            if (c.id !== conversationId) return c
            found = true
            return update(c)
          })
        )
      })
      chat.get.setData({ conversationId }, (c) => (c ? update(c) : c))
      return found
    }

    const patchAllConversations = (update: (c: Conversation) => Conversation) => {
      chat.list.setData(undefined, (list) => list?.map(update))
      const ids = chat.list.getData()?.map((c) => c.id) ?? []
      for (const conversationId of ids) chat.get.setData({ conversationId }, (c) => (c ? update(c) : c))
    }

    const upsertMessage = (message: ChatMessage) => {
      chat.listMessages.setInfiniteData(messagesKey(message.conversationId), (data) => {
        if (!data) return data
        const exists = data.pages.some((page) => page.items.some((m) => m.id === message.id))
        if (exists) {
          return {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: page.items.map((m) => (m.id === message.id ? message : m)),
            })),
          }
        }
        const [newest, ...older] = data.pages
        if (!newest) return data
        return { ...data, pages: [{ ...newest, items: [...newest.items, message] }, ...older] }
      })
    }

    return {
      /** A message arrived (WebSocket) or was confirmed (own send). */
      addMessage(message: ChatMessage, isOpen: boolean) {
        upsertMessage(message)
        const found = patchConversation(message.conversationId, (c) => ({
          ...c,
          lastMessage: message,
          lastMessageAt: message.createdAt,
          unreadCount: message.isMine || isOpen ? c.unreadCount : c.unreadCount + 1,
        }))
        // First message of a conversation that is not in the list yet.
        if (!found) void chat.list.invalidate()
      },

      deleteMessage({ conversationId, messageId }: MessageDeletedEventDto) {
        const hide = (m: ChatMessage): ChatMessage => {
          const replyTo =
            m.replyTo?.id === messageId ? { ...m.replyTo, content: null, isDeleted: true } : m.replyTo
          return m.id === messageId ? { ...m, content: null, isDeleted: true, reactions: [], attachments: [], replyTo } : { ...m, replyTo }
        }
        chat.listMessages.setInfiniteData(messagesKey(conversationId), (data) =>
          data ? { ...data, pages: data.pages.map((page) => ({ ...page, items: page.items.map(hide) })) } : data
        )
        patchConversation(conversationId, (c) => ({ ...c, lastMessage: c.lastMessage ? hide(c.lastMessage) : null }))
      },

      setReactions({ conversationId, messageId, reactions }: MessageReactionEventDto) {
        chat.listMessages.setInfiniteData(messagesKey(conversationId), (data) =>
          data
            ? {
                ...data,
                pages: data.pages.map((page) => ({
                  ...page,
                  items: page.items.map((m) => (m.id === messageId ? { ...m, reactions } : m)),
                })),
              }
            : data
        )
      },

      /** Someone read the conversation: the other person ("Seen"), or me on another device. */
      markRead({ conversationId, userId, readAt }: MessageReadEventDto) {
        const found = patchConversation(conversationId, (c) =>
          c.otherUser && c.otherUser.id === userId
            ? { ...c, otherLastReadAt: readAt }
            : { ...c, unreadCount: 0 }
        )
        // The first message was read while the list is still loading: that answer can be from before it was read.
        if (!found) void chat.list.invalidate()
      },

      clearUnread(conversationId: string) {
        patchConversation(conversationId, (c) => (c.unreadCount === 0 ? c : { ...c, unreadCount: 0 }))
      },

      setPresence({ userId, isOnline }: PresenceEventDto) {
        patchAllConversations((c) => ({
          ...c,
          otherUser: c.otherUser?.id === userId ? { ...c.otherUser, isOnline } : c.otherUser,
          participants: c.participants.map((p) => (p.id === userId ? { ...p, isOnline } : p)),
        }))
        utils.app.chat.friends.overview.setData(undefined, (overview) =>
          overview && {
            ...overview,
            friends: overview.friends.map((f) => (f.user.id === userId ? { ...f, user: { ...f.user, isOnline } } : f)),
          }
        )
      },

      invalidateAll() {
        return utils.app.chat.invalidate()
      },

      invalidateFriends() {
        void utils.app.chat.friends.invalidate()
        // canSend depends on the friendship.
        void chat.list.invalidate()
        void chat.get.invalidate()
      },
    }
  }, [utils])
}
