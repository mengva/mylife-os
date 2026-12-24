"use client"

import { useEffect } from "react"
import { TRPCClientError } from "@trpc/client"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { safeUploadFileName, uploadToStorage } from "@/lib/media/upload-to-storage"
import type { Locale } from "@workspace/shared/locale/common"
import { getMediaValidation, MEDIA_FILE_NAME_MAX_LENGTH } from "@workspace/shared/schema/media"
import { NS } from "../songs.constants"

/** What the form will do with the cover when the song is saved. */
export type CoverChange =
  | { kind: "keep" }
  /** `previewUrl` is a local object URL; SongCoverField releases it when the change is replaced. */
  | { kind: "file"; file: File; previewUrl: string }
  | { kind: "remove" }

export const KEEP_COVER: CoverChange = { kind: "keep" }

const uploadRequest = (file: File) => ({
  purpose: "SONG_COVER" as const,
  fileName: safeUploadFileName(file.name, MEDIA_FILE_NAME_MAX_LENGTH),
  mimeType: file.type,
  sizeBytes: file.size,
})

/** First message of the shared upload rules (type, size) for a chosen image, or null. */
export function coverFileError(file: File, locale: Locale): string | null {
  const result = getMediaValidation(locale).zodValidationCreateImageUpload.safeParse(uploadRequest(file))
  return result.success ? null : (result.error.issues[0]?.message ?? null)
}

/** Releases a chosen image's preview URL once it is no longer shown (replaced, or the form closed). */
export function useReleasePreview(change: CoverChange) {
  const previewUrl = change.kind === "file" ? change.previewUrl : null
  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])
}

/**
 * Applies a cover change to a saved song: asks the API to sign an upload, sends the
 * image straight to storage, then sets it as the cover (the API checks the stored file).
 * Errors are shown as toasts and re-thrown.
 */
export function useSongCover() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const createUpload = trpc.app.media.createImageUpload.useMutation()
  const setCover = trpc.app.music.songs.setCover.useMutation({ onSuccess: () => utils.app.music.songs.invalidate() })

  return async (songId: string, change: CoverChange): Promise<void> => {
    if (change.kind === "keep") return
    if (change.kind === "remove") {
      await runWithToast(setCover.mutateAsync({ id: songId, assetId: null }), t("error.cover"))
      return
    }
    let assetId: string
    try {
      // The field already showed rule errors in the user's language; this only narrows the types.
      const request = getMediaValidation().zodValidationCreateImageUpload.parse(uploadRequest(change.file))
      const signed = await createUpload.mutateAsync(request)
      await uploadToStorage(signed.upload, change.file)
      assetId = signed.assetId
    } catch (error) {
      // API refusals (e.g. too many uploads) come localized; a storage or network failure gets ours.
      toast.error(error instanceof TRPCClientError && error.message ? error.message : t("error.coverUpload"))
      throw error
    }
    await runWithToast(setCover.mutateAsync({ id: songId, assetId }), t("error.cover"))
  }
}
