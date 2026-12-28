import { afterEach, beforeEach, describe, expect, it } from "bun:test"
import type { ZodValidationRecordListenInput } from "@workspace/shared/schema/music"
import { resetUserStores } from "@/lib/store/user-store"
import { mountPlayer, playerControls, stopPlayer } from "./player.controls"
import { createPlayer } from "./player.engine"
import { usePlayerStore } from "./player.store"
import type { PlayerTrack } from "./player.types"

/** An audio element without sound: `listen` moves its time on in small steps, as a browser does. */
class FakeAudio extends EventTarget {
  src = ""
  currentTime = 0
  duration = 60
  paused = true
  ended = false
  failure: unknown = null

  play() {
    if (this.failure) return Promise.reject(this.failure)
    if (this.ended) this.currentTime = 0
    this.paused = false
    this.ended = false
    this.dispatchEvent(new Event("play"))
    return Promise.resolve()
  }
  pause() {
    if (this.paused) return
    this.paused = true
    this.dispatchEvent(new Event("pause"))
  }
  removeAttribute() {
    this.src = ""
  }
  listen(seconds: number) {
    for (let i = 0; i < seconds * 4; i++) {
      this.currentTime += 0.25
      this.dispatchEvent(new Event("timeupdate"))
    }
  }
  /** The browser says "pause" first, and then "ended". */
  finish() {
    this.ended = true
    this.pause()
    this.dispatchEvent(new Event("ended"))
  }
}

const track = (id: string): PlayerTrack => ({
  id, kind: "DEMO", title: `Track ${id}`, fileName: `${id}.mp3`, mimeType: "audio/mpeg", sizeBytes: 1, durationSeconds: 60,
  isPrimary: false, versionNumber: null, createdAt: "2026-12-28T00:00:00.000Z", streamUrl: `https://audio.test/${id}`,
  song: { id: `song-${id}`, title: `Song ${id}`, genre: null },
})
const [A, B, C] = [track("a"), track("b"), track("c")]
const QUEUE = [A, B, C]

let audio: FakeAudio
let listens: ZodValidationRecordListenInput[]
let player: ReturnType<typeof createPlayer>

beforeEach(() => {
  resetUserStores()
  audio = new FakeAudio()
  listens = []
  let ids = 0
  player = createPlayer({
    audio: audio as unknown as HTMLAudioElement,
    // A new track starts at 0 in a browser; here its source does that.
    onListen: (input) => listens.push(input),
    createId: () => {
      audio.currentTime = 0
      return `listen-${++ids}`
    },
  })
})
afterEach(() => player.dispose())

/** The last save of each listen, which is what stays in the history. */
const kept = () => [...new Map(ends().map((end) => [end[0], end])).values()]
const state = () => usePlayerStore.getState()
const ends = () => listens.map(({ listenId, audioId, status, lastPosition, listenedSeconds }) => [listenId, audioId, status, lastPosition, listenedSeconds])

describe("playing", () => {
  it("plays a track, and pauses and continues it when it is pressed again", () => {
    player.play(A, QUEUE)
    expect(state()).toMatchObject({ current: A, isPlaying: true, duration: 60 })
    expect(audio.src).toBe(A.streamUrl)
    player.play(A, QUEUE)
    expect(state().isPlaying).toBe(false)
    player.toggle()
    expect(state()).toMatchObject({ current: A, isPlaying: true })
  })

  it("goes to the next and the previous track, around the ends of the list", () => {
    player.play(C, QUEUE)
    player.next()
    expect(state().current).toBe(A)
    player.previous()
    expect(state().current).toBe(C)
  })

  it("follows the list when it is sorted another way", () => {
    player.play(A, QUEUE)
    player.setQueue([A, C, B])
    player.next()
    expect(state().current).toBe(C)
  })

  it("shows an error when a file cannot be played, but not when another track was chosen meanwhile", async () => {
    audio.failure = new Error("not supported")
    player.play(A, QUEUE)
    await Promise.resolve()
    await Promise.resolve()
    expect(state()).toMatchObject({ isPlaying: false, hasError: true })

    audio.failure = new DOMException("interrupted", "AbortError")
    player.play(B, QUEUE)
    await Promise.resolve()
    await Promise.resolve()
    expect(state().hasError).toBe(false)
  })

  it("does nothing without a track", () => {
    player.toggle()
    player.next()
    player.seek(10)
    expect(state()).toEqual(usePlayerStore.getInitialState())
  })
})

describe("what is saved in the listening history", () => {
  it("saves a finished track as completed and plays the next one", () => {
    player.play(A, QUEUE)
    audio.listen(10)
    audio.finish()
    expect(kept()).toEqual([["listen-1", "a", "COMPLETED", 10, 10]])
    expect(state()).toMatchObject({ current: B, isPlaying: true })
  })

  it("saves a pause, and continues the same listen afterwards", () => {
    player.play(A, QUEUE)
    audio.listen(5)
    player.toggle()
    player.toggle()
    audio.listen(4)
    player.next()
    expect(ends()).toEqual([
      ["listen-1", "a", "STOPPED", 3, 3],
      ["listen-1", "a", "PAUSED", 5, 5],
      ["listen-1", "a", "SKIPPED", 9, 9],
    ])
  })

  it("saves the listen early and then every 10 seconds while it plays, so a closed tab keeps it", () => {
    player.play(A, QUEUE)
    audio.listen(24)
    expect(ends()).toEqual([
      ["listen-1", "a", "STOPPED", 3, 3],
      ["listen-1", "a", "STOPPED", 13, 13],
      ["listen-1", "a", "STOPPED", 23, 23],
    ])
    expect(state().listenId).toBe("listen-1")
  })

  it("does not count a jump as listening", () => {
    player.play(A, QUEUE)
    audio.listen(4)
    player.seek(50)
    audio.listen(4)
    player.stop()
    expect(kept()).toEqual([["listen-1", "a", "STOPPED", 54, 8]])
  })

  it("leaves out listens under 3 seconds", () => {
    player.play(A, QUEUE)
    audio.listen(2)
    player.next()
    player.stop()
    expect(listens).toEqual([])
  })

  it("starts a new listen when the same track plays again", () => {
    player.play(A, [A])
    audio.listen(5)
    audio.finish()
    audio.listen(5)
    player.stop()
    expect(kept()).toEqual([
      ["listen-1", "a", "COMPLETED", 5, 5],
      ["listen-2", "a", "STOPPED", 5, 5],
    ])
  })
})

describe("stopping", () => {
  it("empties the player, stops the sound and saves the listen", () => {
    player.play(A, QUEUE)
    audio.listen(6)
    player.stop()
    expect(state()).toEqual(usePlayerStore.getInitialState())
    expect(audio).toMatchObject({ paused: true, src: "" })
    expect(kept()).toEqual([["listen-1", "a", "STOPPED", 6, 6]])
  })

  it("no longer listens to the audio element after dispose", () => {
    player.dispose()
    audio.dispatchEvent(new Event("play"))
    expect(state().isPlaying).toBe(false)
  })
})

describe("signing out", () => {
  it("stops the music and waits until the listen is saved", async () => {
    let finish = () => {}
    const unmount = mountPlayer({ player, saved: () => new Promise((resolve) => (finish = resolve)) })
    playerControls.play(A, QUEUE)
    let done = false
    const stopping = stopPlayer().then(() => (done = true))
    expect(state().current).toBeNull()
    await Promise.resolve()
    expect(done).toBe(false)
    finish()
    await stopping
    expect(done).toBe(true)
    unmount()
  })

  it("does nothing on a page without a player", async () => {
    await stopPlayer()
    playerControls.play(A, QUEUE)
    expect(state().current).toBeNull()
  })
})
