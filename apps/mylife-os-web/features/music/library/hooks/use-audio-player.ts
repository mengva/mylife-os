"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { ListenEndStatus, ZodValidationRecordListenInput } from "@workspace/shared/schema/music"
import { MIN_LISTEN_SECONDS } from "../library.constants"
import type { LibraryTrack } from "../library.types"

interface Options {
  /** Tracks in their current on-screen order (used by next / previous). */
  queue: LibraryTrack[]
  /** Called when a listen ends (track finished, skipped or stopped). */
  onListen: (input: ZodValidationRecordListenInput) => void
}

/**
 * Plays library tracks with one shared HTMLAudioElement and measures how long
 * each track was really listened to (seeking does not count as listening).
 */
export function useAudioPlayer({ queue, onListen }: Options) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [current, setCurrent] = useState<LibraryTrack | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const [duration, setDuration] = useState(0)
  const [hasError, setHasError] = useState(false)

  // Latest values for the audio event listeners (registered once).
  const currentRef = useRef<LibraryTrack | null>(null)
  const queueRef = useRef(queue)
  const onListenRef = useRef(onListen)
  const listenedRef = useRef(0)
  const lastTimeRef = useRef(0)
  useEffect(() => {
    queueRef.current = queue
    onListenRef.current = onListen
  }, [queue, onListen])

  const report = useCallback((status: ListenEndStatus) => {
    const track = currentRef.current
    const audio = audioRef.current
    const listened = Math.round(listenedRef.current)
    listenedRef.current = 0
    if (!track || !audio || listened < MIN_LISTEN_SECONDS) return
    onListenRef.current({
      audioId: track.id,
      source: "LIBRARY",
      status,
      lastPosition: Math.round(audio.currentTime),
      listenedSeconds: listened,
    })
  }, [])

  const load = useCallback((track: LibraryTrack) => {
    const audio = audioRef.current
    if (!audio) return
    currentRef.current = track
    setCurrent(track)
    setHasError(false)
    setPosition(0)
    setDuration(track.durationSeconds ?? 0)
    lastTimeRef.current = 0
    audio.src = track.streamUrl
    audio.play().catch(() => {
      setIsPlaying(false)
      setHasError(true)
    })
  }, [])

  const step = useCallback(
    (direction: 1 | -1, status: ListenEndStatus) => {
      const list = queueRef.current
      if (!list.length) return
      report(status)
      const index = list.findIndex((t) => t.id === currentRef.current?.id)
      const next = list[(index + direction + list.length) % list.length]
      if (next) load(next)
    },
    [load, report],
  )

  // Create the audio element once (browser only).
  useEffect(() => {
    const audio = new Audio()
    audio.preload = "metadata"
    audioRef.current = audio

    const onTime = () => {
      const delta = audio.currentTime - lastTimeRef.current
      // Small forward steps are listening; big jumps are seeks.
      if (delta > 0 && delta < 2) listenedRef.current += delta
      lastTimeRef.current = audio.currentTime
      setPosition(audio.currentTime)
    }
    const onMeta = () => {
      if (Number.isFinite(audio.duration)) setDuration(audio.duration)
    }
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    const onError = () => {
      setIsPlaying(false)
      setHasError(true)
    }
    const onEnded = () => step(1, "COMPLETED")

    audio.addEventListener("timeupdate", onTime)
    audio.addEventListener("loadedmetadata", onMeta)
    audio.addEventListener("play", onPlay)
    audio.addEventListener("pause", onPause)
    audio.addEventListener("error", onError)
    audio.addEventListener("ended", onEnded)
    return () => {
      report("STOPPED")
      audio.pause()
      audio.removeAttribute("src")
      audio.removeEventListener("timeupdate", onTime)
      audio.removeEventListener("loadedmetadata", onMeta)
      audio.removeEventListener("play", onPlay)
      audio.removeEventListener("pause", onPause)
      audio.removeEventListener("error", onError)
      audio.removeEventListener("ended", onEnded)
      audioRef.current = null
    }
  }, [report, step])

  /** Plays a track, or toggles play/pause when it is already the current one. */
  const play = useCallback(
    (track: LibraryTrack) => {
      const audio = audioRef.current
      if (!audio) return
      if (currentRef.current?.id === track.id) {
        if (audio.paused) {
          audio.play().catch(() => setHasError(true))
        } else {
          audio.pause()
        }
        return
      }
      report("SKIPPED")
      load(track)
    },
    [load, report],
  )

  const toggle = useCallback(() => {
    if (currentRef.current) play(currentRef.current)
  }, [play])

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current
    if (!audio || !currentRef.current) return
    audio.currentTime = seconds
    lastTimeRef.current = seconds
    setPosition(seconds)
  }, [])

  return {
    current,
    isPlaying,
    position,
    duration,
    hasError,
    play,
    toggle,
    seek,
    next: () => step(1, "SKIPPED"),
    previous: () => step(-1, "SKIPPED"),
  }
}
