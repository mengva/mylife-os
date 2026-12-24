"use client"

import { useEffect, useRef } from "react"
import trpc from "@/lib/trpc/client"
import { useRealtimeConnection, useRealtimeEvent } from "@/lib/realtime"
import { CHAT_SERVER_EVENTS } from "@workspace/shared/schema/chat"
import type { FriendRequest } from "../friends.types"
import { findNewRequests } from "../friends.utils"
import { useFriends } from "./use-friends"

/**
 * Received friend requests, live on every page: keeps the shared WebSocket open while mounted.
 * `onNewRequest` runs once for each request that arrives after the first load.
 */
export function useFriendRequestNotifications(onNewRequest: (request: FriendRequest) => void) {
  const utils = trpc.useUtils()
  const ticket = trpc.app.chat.conversations.wsTicket.useMutation()
  const { overview, isLoading, isError, refetch, respond } = useFriends()
  const { incoming } = overview

  useRealtimeConnection(
    async () => (await ticket.mutateAsync()).ticket,
    // Events sent while the socket was down are lost: reload chat data.
    () => void utils.app.chat.invalidate()
  )
  useRealtimeEvent(CHAT_SERVER_EVENTS.FRIENDS_CHANGED, () => void utils.app.chat.friends.invalidate())

  // The chat pages apply these events to the cache only while they are open. Elsewhere, mark
  // the chat data as old (without loading it), so those pages reload it when they open.
  const markChatStale = () => void utils.app.chat.invalidate(undefined, { refetchType: "none" })
  useRealtimeEvent(CHAT_SERVER_EVENTS.MESSAGE_NEW, markChatStale)
  useRealtimeEvent(CHAT_SERVER_EVENTS.MESSAGE_DELETED, markChatStale)
  useRealtimeEvent(CHAT_SERVER_EVENTS.MESSAGE_READ, markChatStale)
  useRealtimeEvent(CHAT_SERVER_EVENTS.PRESENCE, markChatStale)

  const onNewRequestRef = useRef(onNewRequest)
  useEffect(() => {
    onNewRequestRef.current = onNewRequest
  })

  const knownIds = useRef<ReadonlySet<string> | null>(null)
  useEffect(() => {
    if (isLoading || isError) return
    findNewRequests(knownIds.current, incoming).forEach((request) => onNewRequestRef.current(request))
    knownIds.current = new Set(incoming.map((request) => request.friendshipId))
  }, [incoming, isLoading, isError])

  return { requests: incoming, isLoading, isError, refetch, respond }
}
