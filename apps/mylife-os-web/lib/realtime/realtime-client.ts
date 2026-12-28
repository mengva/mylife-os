import { publicEnv } from "../../config/env"
import { resolveApiBaseUrl } from "../api-url/api-url.js"

// One shared WebSocket to the API for the whole tab.
//
// The socket is authenticated with a one-time ticket (see the server's util.wsTicket):
// the caller passes `getTicket`, which asks a protected tRPC procedure for one.
// Components "acquire" the connection while they need it; the socket closes when the
// last one releases it, and reconnects with backoff while someone still needs it.

export type RealtimeStatus = "idle" | "connecting" | "open" | "closed"

type EventListener = (data: unknown) => void
type StatusListener = (status: RealtimeStatus, info: { reconnected: boolean }) => void

const MIN_RETRY_MS = 1_000
const MAX_RETRY_MS = 30_000

const toWsUrl = (ticket: string): string => {
  const base = resolveApiBaseUrl(publicEnv.apiUrl, publicEnv.apiBaseUrl)
  const url = new URL("/ws", base)
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:"
  url.searchParams.set("ticket", ticket)
  return url.toString()
}

class RealtimeClient {
  private socket: WebSocket | null = null
  private users = 0
  private getTicket: (() => Promise<string>) | null = null
  private retryMs = MIN_RETRY_MS
  private retryTimer: ReturnType<typeof setTimeout> | null = null
  private hasConnectedBefore = false
  /** The latest connect(). An older one that is still waiting for its ticket must not open a second socket. */
  private attempt = 0
  private status: RealtimeStatus = "idle"
  private readonly eventListeners = new Map<string, Set<EventListener>>()
  private readonly statusListeners = new Set<StatusListener>()

  /** Starts (or keeps) the connection. Call the returned function to release it. */
  acquire(getTicket: () => Promise<string>): () => void {
    this.getTicket = getTicket
    this.users++
    if (this.users === 1) void this.connect()
    let released = false
    return () => {
      if (released) return
      released = true
      this.users = Math.max(0, this.users - 1)
      if (this.users === 0) this.disconnect()
    }
  }

  on(event: string, listener: EventListener): () => void {
    let set = this.eventListeners.get(event)
    if (!set) {
      set = new Set()
      this.eventListeners.set(event, set)
    }
    set.add(listener)
    return () => set?.delete(listener)
  }

  onStatus(listener: StatusListener): () => void {
    this.statusListeners.add(listener)
    return () => this.statusListeners.delete(listener)
  }

  getStatus(): RealtimeStatus {
    return this.status
  }

  /** Sends `{ type, data }`. Dropped silently when the socket is not open. */
  send(type: string, data: unknown): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type, data }))
    }
  }

  private setStatus(status: RealtimeStatus, reconnected = false) {
    this.status = status
    for (const listener of this.statusListeners) listener(status, { reconnected })
  }

  private async connect(): Promise<void> {
    if (typeof window === "undefined" || !this.getTicket || this.users === 0) return
    if (this.socket && this.socket.readyState <= WebSocket.OPEN) return

    const attempt = ++this.attempt
    this.setStatus("connecting")
    let ticket: string
    try {
      ticket = await this.getTicket()
    } catch (error) {
      if (attempt !== this.attempt) return
      const code = (error as { data?: { code?: string } } | null)?.data?.code
      this.setStatus("closed")
      // Signed out: do not keep retrying.
      if (code !== "UNAUTHORIZED" && code !== "FORBIDDEN") this.scheduleRetry()
      return
    }
    if (this.users === 0 || attempt !== this.attempt) return

    const socket = new WebSocket(toWsUrl(ticket))
    this.socket = socket

    socket.onopen = () => {
      this.retryMs = MIN_RETRY_MS
      const reconnected = this.hasConnectedBefore
      this.hasConnectedBefore = true
      this.setStatus("open", reconnected)
    }

    socket.onmessage = (event) => {
      if (typeof event.data !== "string") return
      let frame: { event?: unknown; data?: unknown }
      try {
        frame = JSON.parse(event.data)
      } catch {
        return
      }
      if (typeof frame.event !== "string") return
      const listeners = this.eventListeners.get(frame.event)
      if (listeners) for (const listener of listeners) listener(frame.data)
    }

    socket.onclose = () => {
      if (this.socket === socket) this.socket = null
      this.setStatus("closed")
      this.scheduleRetry()
    }
  }

  private scheduleRetry() {
    if (this.users === 0 || this.retryTimer) return
    const delay = this.retryMs
    this.retryMs = Math.min(MAX_RETRY_MS, this.retryMs * 2)
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null
      void this.connect()
    }, delay)
  }

  private disconnect() {
    this.attempt++
    if (this.retryTimer) {
      clearTimeout(this.retryTimer)
      this.retryTimer = null
    }
    const socket = this.socket
    this.socket = null
    if (socket) {
      socket.onclose = null
      socket.close(1000, "No longer needed")
    }
    this.setStatus("idle")
  }
}

export const realtimeClient = new RealtimeClient()
