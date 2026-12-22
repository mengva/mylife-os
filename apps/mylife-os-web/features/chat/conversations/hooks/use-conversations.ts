"use client"

import trpc from "@/lib/trpc/client"
import { getApiErrorMessage } from "@/lib/finance/finance-format"
import toast from "react-hot-toast"

export function useConversations() {
  const query = trpc.app.chat.conversations.list.useQuery()
  return {
    conversations: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  }
}

/** One conversation (used when it is not in the list yet, e.g. a new chat with no messages). */
export function useConversation(conversationId: string | null) {
  const query = trpc.app.chat.conversations.get.useQuery(
    { conversationId: conversationId ?? "" },
    { enabled: conversationId !== null, retry: false }
  )
  return { conversation: query.data ?? null, isLoading: query.isLoading && conversationId !== null, isError: query.isError }
}

/** Opens (or creates) the direct conversation with a friend. Resolves with its id. */
export function useOpenDirectConversation(fallbackError: string) {
  const utils = trpc.useUtils()
  const mutation = trpc.app.chat.conversations.openDirect.useMutation({
    onSuccess: (conversation) => utils.app.chat.conversations.get.setData({ conversationId: conversation.id }, conversation),
  })

  return {
    open: async (userId: string): Promise<string | null> => {
      try {
        const conversation = await mutation.mutateAsync({ userId })
        return conversation.id
      } catch (error) {
        toast.error(getApiErrorMessage(error, fallbackError))
        return null
      }
    },
    isOpening: mutation.isPending,
  }
}
