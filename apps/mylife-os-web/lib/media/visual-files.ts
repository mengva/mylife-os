import {
  getMediaValidation,
  MEDIA_FILE_NAME_MAX_LENGTH,
  visualKindOf,
  type ZodValidationCreateChatUpload,
} from "@workspace/shared/schema/media"
import type { Locale } from "@workspace/shared/locale/common"
import { safeUploadFileName } from "./upload-to-storage"

// Photos and videos chosen on the device, for a chat or for the gallery: both have the same rules.

const uploadRequest = (file: File) => ({
  fileName: safeUploadFileName(file.name, MEDIA_FILE_NAME_MAX_LENGTH),
  mimeType: file.type,
  sizeBytes: file.size,
})

/** What the API needs to sign the upload of a file that visualFileError accepted. */
export const toUploadRequest = (file: File): ZodValidationCreateChatUpload =>
  getMediaValidation().zodValidationCreateChatUpload.parse(uploadRequest(file))

/** First message of the shared upload rules (type, size) for a chosen file, or null. */
export function visualFileError(file: File, locale: Locale): string | null {
  const result = getMediaValidation(locale).zodValidationCreateChatUpload.safeParse(uploadRequest(file))
  return result.success ? null : (result.error.issues[0]?.message ?? null)
}

/** The chosen files that can be used, and one line for each that cannot. `room`: how many more there is place for. */
export function pickVisualFiles(
  chosen: File[],
  room: number,
  check: (file: File) => string | null,
  limitMessage: string
): { files: File[]; issues: string[] } {
  const accepted: File[] = []
  const issues: string[] = []
  for (const file of chosen) {
    const problem = check(file)
    if (problem) issues.push(`${file.name}: ${problem}`)
    else accepted.push(file)
  }
  if (accepted.length > room) issues.push(limitMessage)
  return { files: accepted.slice(0, Math.max(0, room)), issues }
}

export const fileKind = (file: File) => visualKindOf(file.type)
