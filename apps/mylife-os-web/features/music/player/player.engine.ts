import type { ListenEndStatus, ZodValidationRecordListenInput } from "@workspace/shared/schema/music"
import { MIN_LISTEN_SECONDS, SAVE_EVERY_SECONDS } from "./player.constants"
import { usePlayerStore } from "./player.store"
import type { PlayerTrack } from "./player.types"

interface Options {
  audio: HTMLAudioElement
  /** Saves a listen. Called again with the same `listenId` while that listen goes on. */
  onListen: (input: ZodValidationRecordListenInput) => void
  createId: () => string
}

export type Player = ReturnType<typeof createPlayer>

/**
 * Plays tracks with one audio element and measures how long each was really listened to
 * (seeking does not count as listening). It shows what it does in `usePlayerStore`.
 */
export function createPlayer({ audio, onListen, createId }: Options) {
  const store = usePlayerStore
  /** Seconds listened to the current track, and how many of them are saved. */
  let listened = 0
  let saved = 0
  let lastTime = 0

  const save = (status: ListenEndStatus) => {
    const { current: track, listenId } = store.getState()
    const listenedSeconds = Math.round(listened)
    if (!track || !listenId || listenedSeconds < MIN_LISTEN_SECONDS) return
    saved = listened
    onListen({
      listenId,
      audioId: track.id,
      source: "LIBRARY",
      status,
      lastPosition: Math.round(audio.currentTime),
      listenedSeconds,
    })
  }

  const start = () => {
    const id = store.getState().listenId
    audio.play().catch((error: unknown) => {
      // Another track was started, or this one paused, before it began: not a failure.
      if (id !== store.getState().listenId || (error instanceof DOMException && error.name === "AbortError")) return
      store.setState({ isPlaying: false, hasError: true })
    })
  }

  const load = (track: PlayerTrack) => {
    listened = 0
    saved = 0
    lastTime = 0
    store.setState({ current: track, listenId: createId(), hasError: false, position: 0, duration: track.durationSeconds ?? 0 })
    audio.src = track.streamUrl
    start()
  }

  const step = (direction: 1 | -1, status: ListenEndStatus) => {
    const { queue, current } = store.getState()
    if (!queue.length) return
    save(status)
    const index = queue.findIndex((track) => track.id === current?.id)
    const next = queue[(index + direction + queue.length) % queue.length]
    if (next) load(next)
  }

  const listeners: Partial<Record<keyof HTMLMediaElementEventMap, () => void>> = {
    timeupdate: () => {
      const delta = audio.currentTime - lastTime
      // Small forward steps are listening; big jumps are seeks.
      if (delta > 0 && delta < 2) listened += delta
      lastTime = audio.currentTime
      store.setState({ position: audio.currentTime })
      // Not finished: "stopped here" is what stays when the tab is closed now.
      if (!audio.paused && listened - saved >= (saved === 0 ? MIN_LISTEN_SECONDS : SAVE_EVERY_SECONDS)) save("STOPPED")
    },
    loadedmetadata: () => {
      if (Number.isFinite(audio.duration)) store.setState({ duration: audio.duration })
    },
    play: () => store.setState({ isPlaying: true }),
    pause: () => {
      store.setState({ isPlaying: false })
      // The browser also says "pause" right before "ended".
      if (!audio.ended) save("PAUSED")
    },
    error: () => {
      // Taking the source away in `stop` is no error.
      if (store.getState().current) store.setState({ isPlaying: false, hasError: true })
    },
    ended: () => step(1, "COMPLETED"),
  }
  const events = Object.entries(listeners)
  for (const [event, listener] of events) audio.addEventListener(event, listener)

  const toggle = () => {
    if (!store.getState().current) return
    if (audio.paused) start()
    else audio.pause()
  }

  /** Ends the listen and empties the player. */
  const stop = () => {
    save("STOPPED")
    store.setState(store.getInitialState(), true)
    audio.pause()
    audio.removeAttribute("src")
  }

  return {
    /** Plays a track of `queue`, or toggles play/pause when it is already the current one. */
    play: (track: PlayerTrack, queue: PlayerTrack[]) => {
      const { current } = store.getState()
      store.setState({ queue })
      if (current?.id === track.id) return toggle()
      save("SKIPPED")
      load(track)
    },
    /** The list the current track is in has changed (sorted, filtered, another page). */
    setQueue: (queue: PlayerTrack[]) => store.setState({ queue }),
    toggle,
    seek: (seconds: number) => {
      if (!store.getState().current) return
      audio.currentTime = seconds
      lastTime = seconds
      store.setState({ position: seconds })
    },
    next: () => step(1, "SKIPPED"),
    previous: () => step(-1, "SKIPPED"),
    stop,
    dispose: () => {
      stop()
      for (const [event, listener] of events) audio.removeEventListener(event, listener)
    },
  }
}
