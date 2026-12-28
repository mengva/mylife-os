"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import toast from "react-hot-toast"
import type { MessageReactionEmoji } from "@workspace/shared/schema/chat"
import trpc from "@/lib/trpc/client"
import { getApiErrorMessage } from "@/lib/toast/run-with-toast"
import { LINK_REFRESH_INTERVAL_MS, MESSAGES_PAGE_SIZE } from "../conversations.constants"
import { releasePreviews, toSentAttachments } from "../conversations.attachments"
import type { DraftAttachment, MessageReply, PendingMessage, ThreadMessage } from "../conversations.types"
import { createClientMessageId, pendingToThreadMessage, toThreadMessage } from "../conversations.utils"
import { useChatCache } from "./use-chat-cache"

/**
 * Messages of one conversation: loaded pages (oldest first), messages still being
 * sent, sending with retry, deleting, and marking the conversation read.
 */
export function useMessages(conversationId: string, errors: { send: string; delete: string; react: string }) {
  const cache = useChatCache()
  const utils = trpc.useUtils()
  const [pending, setPending] = useState<PendingMessage[]>([])

  const query = trpc.app.chat.conversations.listMessages.useInfiniteQuery(
    { conversationId, limit: MESSAGES_PAGE_SIZE },
    { getNextPageParam: (page) => page.nextCursor ?? undefined, staleTime: Infinity }
  )
  const sendMutation = trpc.app.chat.conversations.sendMessage.useMutation()
  const deleteMutation = trpc.app.chat.conversations.deleteMessage.useMutation()
  const reactMutation = trpc.app.chat.conversations.reactToMessage.useMutation()
  const markReadMutation = trpc.app.chat.conversations.markRead.useMutation()

  const saved = useMemo(
    () => [...(query.data?.pages ?? [])].reverse().flatMap((page) => page.items),
    [query.data]
  )

  const messages: ThreadMessage[] = useMemo(() => {
    const savedIds = new Set(saved.map((m) => m.clientMessageId))
    const stillPending = pending.filter((p) => p.conversationId === conversationId && !savedIds.has(p.clientMessageId))
    return [...saved.map(toThreadMessage), ...stillPending.map(pendingToThreadMessage)]
  }, [saved, pending, conversationId])

  const deliver = useCallback(
    async (item: PendingMessage) => {
      setPending((list) => list.map((p) => (p.clientMessageId === item.clientMessageId ? { ...p, status: "sending" } : p)))
      try {
        const message = await sendMutation.mutateAsync({
          conversationId: item.conversationId,
          content: item.content,
          clientMessageId: item.clientMessageId,
          replyToId: item.replyTo?.id,
          attachments: toSentAttachments(item.attachments),
        })
        cache.addMessage(message, true)
        setPending((list) => list.filter((p) => p.clientMessageId !== item.clientMessageId))
        releasePreviews(item.attachments)
        if (item.attachments.some((file) => file.saveToLibrary)) void utils.app.media.listLibrary.invalidate()
      } catch (error) {
        setPending((list) => list.map((p) => (p.clientMessageId === item.clientMessageId ? { ...p, status: "failed" } : p)))
        toast.error(getApiErrorMessage(error, errors.send))
      }
    },
    [cache, utils, sendMutation, errors.send]
  )

  const send = (content: string, replyTo: MessageReply | null, attachments: DraftAttachment[] = []) => {
    const item: PendingMessage = {
      clientMessageId: createClientMessageId(),
      conversationId,
      content,
      attachments,
      replyTo,
      createdAt: new Date().toISOString(),
      status: "sending",
    }
    setPending((list) => [...list, item])
    void deliver(item)
  }

  const discard = (item: PendingMessage) => {
    setPending((list) => list.filter((p) => p.clientMessageId !== item.clientMessageId))
    releasePreviews(item.attachments)
  }

  // Links to photos and videos expire: load the messages again for new ones, but not over and over for a file that is gone.
  const linksRefreshedAt = useRef(0)
  const refreshLinks = () => {
    if (Date.now() - linksRefreshedAt.current < LINK_REFRESH_INTERVAL_MS) return
    linksRefreshedAt.current = Date.now()
    void query.refetch()
  }

  const remove = async (messageId: string) => {
    try {
      const result = await deleteMutation.mutateAsync({ messageId })
      cache.deleteMessage(result.data)
    } catch (error) {
      toast.error(getApiErrorMessage(error, errors.delete))
    }
  }

  /** Sets my reaction, or removes it with null. */
  const react = async (messageId: string, emoji: MessageReactionEmoji | null) => {
    try {
      cache.setReactions(await reactMutation.mutateAsync({ messageId, emoji }))
    } catch (error) {
      toast.error(getApiErrorMessage(error, errors.react))
    }
  }

  // Mark read when the newest message is from someone else and the tab is visible.
  const newestFromOthers = [...saved].reverse().find((m) => !m.isMine)?.id ?? null
  const { mutate: markRead } = markReadMutation
  useEffect(() => {
    if (!newestFromOthers) return
    const run = () => {
      if (document.visibilityState !== "visible") return
      cache.clearUnread(conversationId)
      markRead({ conversationId, messageId: newestFromOthers })
    }
    run()
    document.addEventListener("visibilitychange", run)
    return () => document.removeEventListener("visibilitychange", run)
  }, [newestFromOthers, conversationId, cache, markRead])

  return {
    messages,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    hasOlder: query.hasNextPage,
    isLoadingOlder: query.isFetchingNextPage,
    loadOlder: () => query.fetchNextPage(),
    send,
    retry: (item: PendingMessage) => void deliver(item),
    discard,
    refreshLinks,
    remove,
    react,
  }
}
