import type { ChatMessage, DraftAttachment, MessageAttachment, ThreadAttachment } from "./conversations.types"

/** Every file is uploaded (or came from the library), so the message can be sent. */
export const areReady = (drafts: DraftAttachment[]): boolean => drafts.every((draft) => draft.status === "ready")

/** Only ids: the server knows the rest of each file. */
export const toSentAttachments = (drafts: DraftAttachment[]) =>
  drafts.flatMap(({ source, assetId, saveToLibrary }) => (assetId ? [{ source, assetId, saveToLibrary }] : []))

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
