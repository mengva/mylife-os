"use client"

import { useEffect } from "react"
import trpc from "@/lib/trpc/client"
import type { Locale } from "@workspace/shared/locale/common"
import { getMediaValidation, MEDIA_FILE_NAME_MAX_LENGTH, type MediaPurpose } from "@workspace/shared/schema/media"
import { safeUploadFileName, uploadToStorage } from "./upload-to-storage"

const uploadRequest = (purpose: MediaPurpose, file: File) => ({
  purpose,
  fileName: safeUploadFileName(file.name, MEDIA_FILE_NAME_MAX_LENGTH),
  mimeType: file.type,
  sizeBytes: file.size,
})

/** First message of the shared upload rules (type, size) for a chosen image, or null. */
export function imageFileError(purpose: MediaPurpose, file: File, locale: Locale): string | null {
  const result = getMediaValidation(locale).zodValidationCreateImageUpload.safeParse(uploadRequest(purpose, file))
  return result.success ? null : (result.error.issues[0]?.message ?? null)
}

/**
 * Uploads an image for a purpose and returns its asset id: the API signs the upload, the
 * browser sends the file straight to storage. The feature then links the asset with its own
 * call (e.g. music.songs.setCover), which is where the API checks the stored file.
 * Throws a TRPCClientError (localized) or a StorageUploadError.
 */
export function useImageUpload() {
  const createUpload = trpc.app.media.createImageUpload.useMutation()
  return async (purpose: MediaPurpose, file: File): Promise<string> => {
    // Callers show rule errors first (imageFileError); this only narrows the types.
    const request = getMediaValidation().zodValidationCreateImageUpload.parse(uploadRequest(purpose, file))
    const signed = await createUpload.mutateAsync(request)
    await uploadToStorage(signed.upload, file)
    return signed.assetId
  }
}

/** Releases a local preview URL (URL.createObjectURL) once it is replaced or the component unmounts. */
export function useReleaseObjectUrl(url: string | null) {
  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])
}
