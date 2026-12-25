"use client"

import { findPopup } from "../greetings.utils"
import { useAutoClose } from "./use-auto-close"
import { useClosedGreetings } from "./use-closed-greetings"

/**
 * The time-of-day greeting or meal reminder to show now. It closes by itself. While `waiting`
 * (the user is answering a question) nothing is shown; it comes afterwards.
 */
export function usePopup(now: string, scope: string, waiting: boolean) {
  const { closedIds, close } = useClosedGreetings(scope)
  const popup = waiting ? null : findPopup(now, closedIds)
  const id = popup?.id
  const { hold, release } = useAutoClose(id, close)

  const closeNow = () => {
    // The pointer was on the button that disappears: no "leave" event follows.
    release()
    if (id) close(id)
  }

  return { popup, hold, release, close: closeNow }
}
