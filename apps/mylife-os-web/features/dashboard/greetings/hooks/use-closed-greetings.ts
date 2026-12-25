"use client"

import { useCallback, useMemo, useSyncExternalStore } from "react"
import { addClosedId, parseClosedIds } from "../greetings.utils"

// Greetings the user closed, per scope (user) and browser (localStorage) as an external store.
const listeners = new Set<() => void>()
// Closed in this tab but not saved (storage blocked): kept until the page is reloaded.
const unsaved = new Map<string, string>()

const storageKey = (scope: string) => `greetings-closed:${scope}`

function read(key: string): string | null {
  const kept = unsaved.get(key)
  if (kept !== undefined) return kept
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Closed in another tab.
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

/** `scope`: whose list; the popup uses its own, so its daily ids do not push out closed holidays. */
export function useClosedGreetings(scope: string) {
  const key = storageKey(scope)
  const saved = useSyncExternalStore(subscribe, () => read(key), () => null)
  const closedIds = useMemo(() => parseClosedIds(saved), [saved])

  const close = useCallback(
    (id: string) => {
      const next = addClosedId(read(key), id)
      try {
        window.localStorage.setItem(key, next)
        unsaved.delete(key)
      } catch {
        unsaved.set(key, next)
      }
      listeners.forEach((listener) => listener())
    },
    [key],
  )

  return { closedIds, close }
}
