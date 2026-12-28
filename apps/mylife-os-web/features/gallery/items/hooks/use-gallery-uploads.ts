"use client"

import { useEffect, useRef, useState } from "react"
import { TRPCClientError } from "@trpc/client"
import toast from "react-hot-toast"
import { useT } from "next-i18next/client"
import { StorageUploadError, uploadToStorageWithProgress } from "@/lib/media/upload-to-storage"
import { toUploadRequest } from "@/lib/media/visual-files"
import { getApiErrorMessage } from "@/lib/toast/run-with-toast"
import trpc from "@/lib/trpc/client"
import { NS, PARALLEL_UPLOADS } from "../items.constants"
import type { GalleryUpload } from "../items.types"
import { takenAtOf } from "../items.utils"

/**
 * Sends chosen files straight to storage, a few at a time, and puts each one in the gallery when it has
 * arrived. One that fails stays in the list, to try again or remove. Leaving the page stops the rest.
 */
export function useGalleryUploads() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const createUpload = trpc.app.gallery.createUpload.useMutation()
  const add = trpc.app.gallery.add.useMutation()
  const [uploads, setUploads] = useState<GalleryUpload[]>([])
  const waiting = useRef<GalleryUpload[]>([])
  const running = useRef(new Map<string, AbortController>())
  const added = useRef(0)
  const lastKey = useRef(0)
  const isClosed = useRef(false)

  useEffect(() => {
    const active = running.current
    isClosed.current = false
    return () => {
      isClosed.current = true
      waiting.current = []
      for (const upload of active.values()) upload.abort()
    }
  }, [])

  const change = (key: string, values: Partial<GalleryUpload>) =>
    setUploads((list) => list.map((upload) => (upload.key === key ? { ...upload, ...values } : upload)))
  const drop = (key: string) => setUploads((list) => list.filter((upload) => upload.key !== key))

  const send = async ({ key, file, assetId: storedId }: GalleryUpload, signal: AbortSignal) => {
    let assetId = storedId
    change(key, { status: "uploading", progress: assetId ? 100 : 0, error: null })
    try {
      if (!assetId) {
        const signed = await createUpload.mutateAsync(toUploadRequest(file))
        await uploadToStorageWithProgress(signed.upload, file, (percent) => change(key, { progress: Math.floor(percent) }), signal)
        assetId = signed.assetId
      }
      if (signal.aborted) return
      await add.mutateAsync({ assetId, takenAt: takenAtOf(file) })
      added.current += 1
      drop(key)
      void utils.app.gallery.list.invalidate()
    } catch (error) {
      if (signal.aborted) return
      // The API answered no: it may have deleted the file, so a retry sends it again.
      const isRefused = error instanceof TRPCClientError && Boolean(error.data)
      const message = error instanceof StorageUploadError ? t("uploadError") : getApiErrorMessage(error, t("uploadError"))
      change(key, { status: "failed", error: message, assetId: isRefused ? null : assetId })
    }
  }

  const startNext = () => {
    while (running.current.size < PARALLEL_UPLOADS) {
      const next = waiting.current.shift()
      if (!next) break
      const controller = new AbortController()
      running.current.set(next.key, controller)
      void send(next, controller.signal).finally(() => {
        running.current.delete(next.key)
        if (!isClosed.current) startNext()
      })
    }
    // One message for all the files, when the last one is done.
    if (running.current.size === 0 && added.current > 0) {
      toast.success(t("uploaded", { count: added.current }))
      added.current = 0
    }
  }

  return {
    uploads,
    addFiles: (files: File[]) => {
      const chosen = files.map(
        (file): GalleryUpload => ({ key: String(++lastKey.current), file, status: "waiting", progress: 0, error: null, assetId: null })
      )
      setUploads((list) => [...list, ...chosen])
      waiting.current.push(...chosen)
      startNext()
    },
    retry: (upload: GalleryUpload) => {
      change(upload.key, { status: "waiting", error: null })
      waiting.current.push(upload)
      startNext()
    },
    remove: (upload: GalleryUpload) => {
      waiting.current = waiting.current.filter(({ key }) => key !== upload.key)
      running.current.get(upload.key)?.abort()
      drop(upload.key)
    },
  }
}
