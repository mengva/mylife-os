import { afterEach, beforeEach, describe, expect, it } from "bun:test"
import { realtimeClient } from "./realtime-client"

class FakeSocket {
  static readonly OPEN = 1
  static opened: FakeSocket[] = []
  readyState = 1
  onopen: (() => void) | null = null
  onclose: (() => void) | null = null
  onmessage: ((event: { data: string }) => void) | null = null
  constructor() {
    FakeSocket.opened.push(this)
  }
  close() {}
  send() {}
}

const globals = globalThis as unknown as Record<string, unknown>
const original = { window: globals.window, WebSocket: globals.WebSocket }
const settle = () => new Promise((resolve) => setTimeout(resolve, 5))

describe("realtimeClient", () => {
  beforeEach(() => {
    FakeSocket.opened = []
    globals.window = globalThis
    globals.WebSocket = FakeSocket
  })
  afterEach(() => {
    if (original.window === undefined) delete globals.window
    else globals.window = original.window
    globals.WebSocket = original.WebSocket
  })

  it("opens one socket when it is released and acquired again while waiting for a ticket", async () => {
    realtimeClient.acquire(async () => "first")()
    const release = realtimeClient.acquire(async () => "second")
    await settle()
    expect(FakeSocket.opened).toHaveLength(1)
    release()
  })

  it("shares one socket between several users of the connection", async () => {
    const releaseA = realtimeClient.acquire(async () => "a")
    const releaseB = realtimeClient.acquire(async () => "b")
    await settle()
    expect(FakeSocket.opened).toHaveLength(1)
    releaseA()
    releaseB()
  })

  it("opens no socket when it is released before the ticket arrives", async () => {
    realtimeClient.acquire(async () => "ticket")()
    await settle()
    expect(FakeSocket.opened).toHaveLength(0)
  })
})
