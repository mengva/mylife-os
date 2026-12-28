"use client"

import { useEffect, useRef, useState } from "react"
import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { StorageUploadError, uploadToStorageWithProgress } from "@/lib/media/upload-to-storage"
import { fileKind, toUploadRequest } from "@/lib/media/visual-files"
import { getApiErrorMessage } from "@/lib/toast/run-with-toast"
import { NS } from "../conversations.constants"
import { releasePreviews } from "../conversations.attachments"
import type { DraftAttachment, LibraryItem } from "../conversations.types"
import { createClientMessageId } from "../conversations.utils"

type Draft = DraftAttachment & { conversationId: string }

/**
 * Files chosen for the next message. One from the device is uploaded at once, straight to storage, and is
 * sent by its id later; one from the library is ready immediately. They stay with their conversation, so
 * opening another chat never puts them in it.
 */
export function useAttachments(conversationId: string) {
  const { t } = useT(NS)
  const createUpload = trpc.app.media.createChatUpload.useMutation()
  const [drafts, setDrafts] = useState<Draft[]>([])
  const uploads = useRef(new Map<string, AbortController>())
  const latest = useRef(drafts)
  useEffect(() => {
    latest.current = drafts
  }, [drafts])

  // Leaving the chat drops what was not sent.
  useEffect(() => {
    const running = uploads.current
    return () => {
      for (const upload of running.values()) upload.abort()
      releasePreviews(latest.current)
    }
  }, [])

  const change = (key: string, values: Partial<DraftAttachment>) =>
    setDrafts((list) => list.map((draft) => (draft.key === key ? { ...draft, ...values } : draft)))

  const upload = async (key: string, file: File) => {
    const controller = new AbortController()
    uploads.current.set(key, controller)
    change(key, { status: "uploading", progress: 0, error: null })
    try {
      const signed = await createUpload.mutateAsync(toUploadRequest(file))
      const onProgress = (percent: number) => change(key, { progress: Math.floor(percent) })
      await uploadToStorageWithProgress(signed.upload, file, onProgress, controller.signal)
      change(key, { status: "ready", assetId: signed.assetId, progress: 100 })
    } catch (error) {
      if (controller.signal.aborted) return
      const message = error instanceof StorageUploadError ? t("uploadError") : getApiErrorMessage(error, t("uploadError"))
      change(key, { status: "failed", error: message })
    } finally {
      uploads.current.delete(key)
    }
  }

  const addFiles = (files: File[], saveToLibrary: boolean) => {
    const added = files.map((file): Draft & { file: File } => {
      const kind = fileKind(file)
      return {
        conversationId,
        key: createClientMessageId(),
        source: "DEVICE_UPLOAD",
        assetId: null,
        kind,
        fileName: file.name,
        // Only pictures: the page may not show a local video (Content-Security-Policy).
        previewUrl: kind === "IMAGE" ? URL.createObjectURL(file) : null,
        progress: 0,
        status: "uploading",
        error: null,
        saveToLibrary,
        file,
      }
    })
    setDrafts((list) => [...list, ...added])
    for (const { key, file } of added) void upload(key, file)
  }

  const addFromLibrary = (items: LibraryItem[]) =>
    setDrafts((list) => [
      ...list,
      ...items.map(
        (item): Draft => ({
          conversationId,
          key: createClientMessageId(),
          source: "MYLIFE_LIBRARY",
          assetId: item.assetId,
          kind: item.kind,
          fileName: item.fileName,
          previewUrl: item.thumbnailUrl,
          progress: 100,
          status: "ready",
          error: null,
          saveToLibrary: false,
          file: null,
        })
      ),
    ])

  const remove = (draft: DraftAttachment) => {
    uploads.current.get(draft.key)?.abort()
    releasePreviews([draft])
    setDrafts((list) => list.filter(({ key }) => key !== draft.key))
  }

  const own = drafts.filter((draft) => draft.conversationId === conversationId)
  return {
    drafts: own as DraftAttachment[],
    addFiles,
    addFromLibrary,
    remove,
    retry: (draft: DraftAttachment) => draft.file && void upload(draft.key, draft.file),
    /** Hands the files over to the message being sent, which frees their pictures. */
    take: (): DraftAttachment[] => {
      setDrafts((list) => list.filter((draft) => draft.conversationId !== conversationId))
      return own
    },
  }
}
