"use client"

import { useCallback, useRef } from "react"
import trpc from "@/lib/trpc/client"
import type { ZodValidationRecordListenInput } from "@workspace/shared/schema/music"

/** Saves listens in the background (no toast: playback must not be interrupted). */
export function useRecordListen() {
  const utils = trpc.useUtils()
  const { mutateAsync } = trpc.app.music.library.recordListen.useMutation({
    onSuccess: () => {
      void utils.app.music.library.history.invalidate()
      void utils.app.music.library.stats.invalidate()
      void utils.app.music.history.invalidate()
    },
  })
  // One after the other: a listen is saved several times, and its last save must arrive last.
  const pending = useRef<Promise<void>>(Promise.resolve())

  const record = useCallback(
    (input: ZodValidationRecordListenInput) => {
      pending.current = pending.current.then(() => mutateAsync(input)).then(
        () => undefined,
        () => undefined,
      )
    },
    [mutateAsync],
  )
  const saved = useCallback(() => pending.current, [])

  return { record, saved }
}
