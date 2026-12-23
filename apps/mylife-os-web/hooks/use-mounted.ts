"use client"

import { useSyncExternalStore } from "react"

const subscribe = () => () => {}

/**
 * false during the server render and hydration, true afterwards. Use it before showing
 * values that only exist in the browser (theme or palette from localStorage), so the
 * first client render matches the server HTML.
 */
export function useMounted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
}
