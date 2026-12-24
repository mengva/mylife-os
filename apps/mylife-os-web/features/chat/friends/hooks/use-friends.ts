"use client"

import { useState } from "react"
import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/finance/finance-toast"
import { MARK_ACCEPTANCES_MAX, type FriendRequestAction } from "@workspace/shared/schema/chat"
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

  const markAcceptancesSeen = trpc.app.chat.friends.markAcceptancesSeen.useMutation({
    // Leaves the notifications right away.
    onMutate: ({ friendshipIds }) =>
      utils.app.chat.friends.overview.setData(undefined, (data) =>
        data && { ...data, acceptedRequests: data.acceptedRequests.filter((r) => !friendshipIds.includes(r.friendshipId)) }
      ),
    onSettled: () => utils.app.chat.friends.overview.invalidate(),
  })

  const fallback = t("saveError")

  return {
    overview: query.data ?? { friends: [], incoming: [], outgoing: [], acceptedRequests: [], blocked: [] },
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    sendRequest: (userId: string) => runWithToast(sendRequest.mutateAsync({ userId }), fallback),
    respond: (friendshipId: string, action: FriendRequestAction) =>
      runWithToast(respond.mutateAsync({ friendshipId, action }), fallback),
    cancel: (friendshipId: string) => runWithToast(cancel.mutateAsync({ friendshipId }), fallback),
    /** Runs in the background: if it fails, the notification stays and is marked next time. */
    markAcceptancesSeen: (friendshipIds: string[]) => {
      if (friendshipIds.length > 0) markAcceptancesSeen.mutate({ friendshipIds: friendshipIds.slice(0, MARK_ACCEPTANCES_MAX) })
    },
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
