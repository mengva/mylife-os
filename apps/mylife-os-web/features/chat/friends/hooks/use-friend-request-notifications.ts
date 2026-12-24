"use client"

import { useEffect, useRef } from "react"
import type { FriendRequest } from "../friends.types"
import { findNewRequests } from "../friends.utils"
import { useFriends } from "./use-friends"

/**
 * Received friend requests. They stay current through useChatRealtime, which the top bar mounts.
 * `onNewRequest` runs once for each request that arrives after the first load.
 */
export function useFriendRequestNotifications(onNewRequest: (request: FriendRequest) => void) {
  const { overview, isLoading, isError, refetch, respond } = useFriends()
  const { incoming } = overview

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

  return { requests: incoming, isError, refetch, respond }
}
