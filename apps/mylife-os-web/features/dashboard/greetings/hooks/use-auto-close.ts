"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { POPUP_MS } from "../greetings.constants"

function subscribeVisibility(listener: () => void) {
  document.addEventListener("visibilitychange", listener)
  return () => document.removeEventListener("visibilitychange", listener)
}

/**
 * Calls `close(id)` a few seconds after `id` appears (undefined: nothing to close). The time does
 * not run while the tab is hidden or the popup is held (pointer or focus on it), so it is not missed.
 */
export function useAutoClose(id: string | undefined, close: (id: string) => void) {
  const visible = useSyncExternalStore(subscribeVisibility, () => !document.hidden, () => false)
  const [held, setHeld] = useState(false)

  useEffect(() => {
    if (!id || !visible || held) return
    const timer = setTimeout(() => close(id), POPUP_MS)
    return () => clearTimeout(timer)
  }, [id, visible, held, close])

  return { hold: () => setHeld(true), release: () => setHeld(false) }
}
