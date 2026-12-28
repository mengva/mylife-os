"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { TRPCClientError } from "@trpc/client"
import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { uploadToStorageWithProgress } from "@/lib/media/upload-to-storage"
import type { ZodValidationConfirmAudioUploadInput } from "@workspace/shared/schema/music"
import { NS } from "../upload.constants"
import type { UploadQueueItem } from "../upload.types"
import { audioFileError, audioUploadRequest } from "../upload.utils"

/** Where the files of one "Upload all" go. */
export type UploadTarget = Omit<ZodValidationConfirmAudioUploadInput, "assetId">

/** Code of an API refusal ("CONFLICT", ...); null for a network or storage failure. */
const refusalCode = (error: unknown): string | null =>
  error instanceof TRPCClientError ? ((error.data as { code?: string } | null | undefined)?.code ?? null) : null

/**
 * Upload queue, one file at a time: the API signs the upload, the browser sends the file
 * straight to storage, then the API checks it and adds it to the song.
 */
export function useAudioUpload(onFinished: (result: { done: number; failed: number }) => void) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const utils = trpc.useUtils()
  const createUpload = trpc.app.music.upload.createUpload.useMutation()
  // An audio file shows up in the library, playlists, versions and songs: refresh all music data.
  // It can come with a new song, and the reports count the songs.
  const confirm = trpc.app.music.upload.confirm.useMutation({
    onSuccess: () => void Promise.all([utils.app.music.invalidate(), utils.app.reports.invalidate()]),
  })

  const [queue, setQueue] = useState<UploadQueueItem[]>([])
  const [running, setRunning] = useState(false)
  // The running loop reads the newest queue here; `queue` is what the page shows.
  const queueRef = useRef<UploadQueueItem[]>([])
  const uid = useRef(0)
  const controllerRef = useRef<AbortController | null>(null)

  const change = useCallback((update: (queue: UploadQueueItem[]) => UploadQueueItem[]) => {
    queueRef.current = update(queueRef.current)
    setQueue(queueRef.current)
  }, [])
  const patch = useCallback(
    (id: number, values: Partial<UploadQueueItem>) =>
      change((items) => items.map((item) => (item.id === id ? { ...item, ...values } : item))),
    [change],
  )

  // Leaving the page stops the upload that is running.
  useEffect(() => () => controllerRef.current?.abort(), [])

  const add = (files: FileList) => {
    const items = Array.from(files).map<UploadQueueItem>((file) => {
      const error = audioFileError(file, locale)
      return { id: ++uid.current, file, progress: 0, state: error ? "rejected" : "waiting", error, assetId: null }
    })
    change((current) => [...current, ...items])
  }

  const send = async (item: UploadQueueItem, target: UploadTarget, signal: AbortSignal) => {
    let assetId = item.assetId
    if (!assetId) {
      const signed = await createUpload.mutateAsync(audioUploadRequest(item.file))
      await uploadToStorageWithProgress(signed.upload, item.file, (progress) => patch(item.id, { progress }), signal)
      assetId = signed.assetId
      patch(item.id, { assetId, progress: 100 })
    }
    if (signal.aborted) return
    try {
      await confirm.mutateAsync({ ...target, assetId })
    } catch (error) {
      // Trying again after a lost answer: "already used" means the first try did add the file.
      if (item.assetId && refusalCode(error) === "CONFLICT") return
      throw error
    }
  }

  const start = async (target: UploadTarget) => {
    if (running) return
    const controller = new AbortController()
    controllerRef.current = controller
    setRunning(true)

    let done = 0
    let failed = 0
    // A song has one primary audio: with several files it is the first one that arrives.
    let isPrimary = target.isPrimary
    for (;;) {
      const item = queueRef.current.find((entry) => entry.state === "waiting")
      if (!item || controller.signal.aborted) break
      patch(item.id, { state: "uploading", error: null })
      try {
        await send(item, { ...target, isPrimary }, controller.signal)
        if (controller.signal.aborted) return
        patch(item.id, { state: "done", progress: 100 })
        isPrimary = false
        done++
      } catch (error) {
        if (controller.signal.aborted) return
        // API refusals come localized; a storage or network failure gets our text.
        const code = refusalCode(error)
        patch(item.id, {
          state: "failed",
          error: code && error instanceof Error && error.message ? error.message : t("error.upload"),
          // The stored file was missing or not accepted: send it again next time.
          ...(code === "BAD_REQUEST" ? { assetId: null, progress: 0 } : {}),
        })
        failed++
      }
    }
    if (controller.signal.aborted) return
    setRunning(false)
    onFinished({ done, failed })
  }

  return {
    queue,
    running,
    add,
    remove: (id: number) => change((items) => items.filter((item) => item.id !== id)),
    retry: (id: number) => patch(id, { state: "waiting", error: null }),
    clearFinished: () => change((items) => items.filter((item) => item.state !== "done")),
    start,
    waitingCount: queue.filter((item) => item.state === "waiting").length,
    hasFinished: queue.some((item) => item.state === "done"),
  }
}
