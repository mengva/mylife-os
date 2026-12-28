import {
  getMediaValidation,
  MEDIA_FILE_NAME_MAX_LENGTH,
  visualKindOf,
  type ZodValidationCreateChatUpload,
} from "@workspace/shared/schema/media"
import type { Locale } from "@workspace/shared/locale/common"
import { safeUploadFileName } from "@/lib/media/upload-to-storage"
import type { ChatMessage, DraftAttachment, MessageAttachment, ThreadAttachment } from "./conversations.types"

const uploadRequest = (file: File) => ({
  fileName: safeUploadFileName(file.name, MEDIA_FILE_NAME_MAX_LENGTH),
  mimeType: file.type,
  sizeBytes: file.size,
})

/** What the API needs to sign the upload of a file that chatFileError accepted. */
export const toUploadRequest = (file: File): ZodValidationCreateChatUpload =>
  getMediaValidation().zodValidationCreateChatUpload.parse(uploadRequest(file))

/** First message of the shared upload rules (type, size) for a chosen file, or null. */
export function chatFileError(file: File, locale: Locale): string | null {
  const result = getMediaValidation(locale).zodValidationCreateChatUpload.safeParse(uploadRequest(file))
  return result.success ? null : (result.error.issues[0]?.message ?? null)
}

/** The chosen files that can be sent, and one line for each that cannot. `room`: how many more the message takes. */
export function pickChatFiles(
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

/** Every file is uploaded (or came from the library), so the message can be sent. */
export const areReady = (drafts: DraftAttachment[]): boolean => drafts.every((draft) => draft.status === "ready")

/** Only ids: the server knows the rest of each file. */
export const toSentAttachments = (drafts: DraftAttachment[]) =>
  drafts.flatMap(({ source, assetId, saveToLibrary }) => (assetId ? [{ source, assetId, saveToLibrary }] : []))

export const fileKind = (file: File) => visualKindOf(file.type)

/** A message without text is named after its first file, as on the server. */
export const messageTypeOf = (drafts: DraftAttachment[]): ChatMessage["type"] => drafts[0]?.kind ?? "TEXT"

export const toThreadAttachment = (file: MessageAttachment): ThreadAttachment => ({
  key: file.assetId,
  kind: file.kind,
  url: file.url,
  fileName: file.fileName,
  width: file.width,
  height: file.height,
})

export const draftToThreadAttachment = (draft: DraftAttachment): ThreadAttachment => ({
  key: draft.key,
  kind: draft.kind,
  url: draft.previewUrl,
  fileName: draft.fileName,
  width: null,
  height: null,
})

/** Shape of the frame of one file, known before it is loaded so the messages do not jump. Very long ones are cut. */
export function frameRatio(width: number | null, height: number | null): number {
  if (!width || !height) return 1
  return Math.min(1.8, Math.max(0.6, width / height))
}

/** Frees the local pictures of files that are no longer shown. Links of the server are left alone. */
export function releasePreviews(drafts: DraftAttachment[]): void {
  for (const { previewUrl } of drafts) if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl)
}
