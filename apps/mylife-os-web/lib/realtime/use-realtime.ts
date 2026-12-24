"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"
import { realtimeClient, type RealtimeStatus } from "./realtime-client"

/**
 * Keeps the shared WebSocket open while the component is mounted.
 * `onReconnect` runs after the socket comes back, so callers can reload what they missed.
 */
export function useRealtimeConnection(getTicket: () => Promise<string>, onReconnect?: () => void): void {
  const ticketRef = useRef(getTicket)
  const reconnectRef = useRef(onReconnect)

  useEffect(() => {
    ticketRef.current = getTicket
    reconnectRef.current = onReconnect
  })

  useEffect(() => {
    const offStatus = realtimeClient.onStatus((next, { reconnected }) => {
      if (next === "open" && reconnected) reconnectRef.current?.()
    })
    const release = realtimeClient.acquire(() => ticketRef.current())
    return () => {
      offStatus()
      release()
    }
  }, [])
}

/** The state of the shared WebSocket. Does not open it. */
export function useRealtimeStatus(): RealtimeStatus {
  return useSyncExternalStore(
    (onChange) => realtimeClient.onStatus(onChange),
    () => realtimeClient.getStatus(),
    () => "idle"
  )
}

/** Calls `handler` for every server event with this name. */
export function useRealtimeEvent<T>(event: string, handler: (data: T) => void): void {
  const handlerRef = useRef(handler)

  useEffect(() => {
    handlerRef.current = handler
  })

  useEffect(() => realtimeClient.on(event, (data) => handlerRef.current(data as T)), [event])
}

export { realtimeClient }
