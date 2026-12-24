"use client"

import { useEffect, useRef } from "react"
import type { Friend } from "../friends.types"
import { findNewRequests } from "../friends.utils"
import { useFriends } from "./use-friends"

/**
 * The user's own friend requests that were accepted and that they have not seen yet.
 * `onAccepted` runs once for each one that is accepted after the first load.
 */
export function useAcceptedRequestNotifications(onAccepted: (friend: Friend) => void) {
  const { overview, isLoading, isError, markAcceptancesSeen } = useFriends()
  const { acceptedRequests } = overview

  const onAcceptedRef = useRef(onAccepted)
  useEffect(() => {
    onAcceptedRef.current = onAccepted
  })

  const knownIds = useRef<ReadonlySet<string> | null>(null)
  useEffect(() => {
    if (isLoading || isError) return
    findNewRequests(knownIds.current, acceptedRequests).forEach((friend) => onAcceptedRef.current(friend))
    // Ids stay known: a request is accepted once, even if marking it as seen fails and it comes back.
    knownIds.current = new Set([...(knownIds.current ?? []), ...acceptedRequests.map((friend) => friend.friendshipId)])
  }, [acceptedRequests, isLoading, isError])

  return {
    accepted: acceptedRequests,
    markSeen: () => markAcceptancesSeen(acceptedRequests.map((friend) => friend.friendshipId)),
  }
}
