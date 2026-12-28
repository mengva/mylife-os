"use client"

import { useEffect, useRef } from "react"
import { mountPlayer } from "../player.controls"
import { createPlayer } from "../player.engine"
import { useRecordListen } from "./use-record-listen"

/** Keeps the one audio element of the app while its caller is on the screen. */
export function usePlayer() {
  const { record, saved } = useRecordListen()
  // The newest function, without starting the player again when it changes.
  const recordRef = useRef(record)
  useEffect(() => {
    recordRef.current = record
  }, [record])

  useEffect(() => {
    const audio = new Audio()
    audio.preload = "metadata"
    const player = createPlayer({
      audio,
      onListen: (input) => recordRef.current(input),
      createId: () => crypto.randomUUID(),
    })
    const unmount = mountPlayer({ player, saved })
    return () => {
      player.dispose()
      unmount()
    }
  }, [saved])
}
