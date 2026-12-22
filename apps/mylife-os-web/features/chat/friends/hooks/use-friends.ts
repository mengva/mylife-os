"use client"

import { useState } from "react"
import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/finance/finance-toast"
import type { FriendRequestAction } from "@/server/packages/schema/chat"
import { NS } from "../friends.constants"

export function useFriends() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  // Friendship changes affect the friends list, search results and who can be messaged.
  const onSuccess = () => utils.app.chat.invalidate()

  const query = trpc.app.chat.friends.overview.useQuery()
  const sendRequest = trpc.app.chat.friends.sendRequest.useMutation({ onSuccess })
  const respond = trpc.app.chat.friends.respond.useMutation({ onSuccess })
  const cancel = trpc.app.chat.friends.cancel.useMutation({ onSuccess })
  const remove = trpc.app.chat.friends.remove.useMutation({ onSuccess })
  const block = trpc.app.chat.friends.block.useMutation({ onSuccess })
  const unblock = trpc.app.chat.friends.unblock.useMutation({ onSuccess })

  const fallback = t("saveError")

  return {
    overview: query.data ?? { friends: [], incoming: [], outgoing: [], blocked: [] },
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    sendRequest: (userId: string) => runWithToast(sendRequest.mutateAsync({ userId }), fallback),
    respond: (friendshipId: string, action: FriendRequestAction) =>
      runWithToast(respond.mutateAsync({ friendshipId, action }), fallback),
    cancel: (friendshipId: string) => runWithToast(cancel.mutateAsync({ friendshipId }), fallback),
    remove: (userId: string) => runWithToast(remove.mutateAsync({ userId }), fallback),
    block: (userId: string) => runWithToast(block.mutateAsync({ userId }), fallback),
    unblock: (userId: string) => runWithToast(unblock.mutateAsync({ userId }), fallback),
  }
}

/** Exact email / phone search. Runs only after the user submits a query. */
export function useFriendSearch() {
  const [query, setQuery] = useState<string | null>(null)
  const result = trpc.app.chat.friends.search.useQuery({ query: query ?? "" }, { enabled: query !== null, retry: false })
  return {
    search: setQuery,
    clear: () => setQuery(null),
    hasSearched: query !== null,
    result: result.data ?? null,
    isSearching: result.isFetching,
  }
}
