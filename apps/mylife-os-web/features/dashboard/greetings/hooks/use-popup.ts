"use client"

import { useContext, useEffect, useState, useSyncExternalStore } from "react"
import { UserAuthContext } from "@/lib/auth/user-auth-context"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { POPUP_MS } from "../greetings.constants"
import { findPopup, nowMinute } from "../greetings.utils"
import { useClock } from "./use-clock"
import { useClosedGreetings } from "./use-closed-greetings"

function subscribeVisibility(listener: () => void) {
  document.addEventListener("visibilitychange", listener)
  return () => document.removeEventListener("visibilitychange", listener)
}

/**
 * The time-of-day greeting or meal reminder to show now, with the signed-in user's first name
 * ("" for a guest). It closes by itself; the time does not run while the tab is hidden or the
 * user points at the popup, so it is not missed.
 */
export function usePopup() {
  const locale = useAppLocale()
  const now = useClock(nowMinute)
  const auth = useContext(UserAuthContext)
  const { closedIds, close } = useClosedGreetings(`popup:${auth?.userId || "guest"}`)
  const visible = useSyncExternalStore(subscribeVisibility, () => !document.hidden, () => false)
  const [held, setHeld] = useState(false)

  const user = auth && "firstName" in auth.userData ? auth.userData : null
  const name = (locale === "en" && user?.englishFirstName) || user?.firstName || ""
  const popup = findPopup(now, closedIds)
  const id = popup?.id

  useEffect(() => {
    if (!id || !visible || held) return
    const timer = setTimeout(() => close(id), POPUP_MS)
    return () => clearTimeout(timer)
  }, [id, visible, held, close])

  const closeNow = () => {
    // The pointer was on the button that disappears: no "leave" event follows.
    setHeld(false)
    if (id) close(id)
  }

  return { popup, name, hold: () => setHeld(true), release: () => setHeld(false), close: closeNow }
}
