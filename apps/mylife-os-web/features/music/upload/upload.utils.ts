import { safeUploadFileName } from "@/lib/media/upload-to-storage"
import type { Locale } from "@workspace/shared/locale/common"
import { getMediaFieldValidation, MEDIA_FILE_NAME_MAX_LENGTH } from "@workspace/shared/schema/media"

/** What the API is asked for: a cleaned file name and the size. */
export const audioUploadRequest = (file: Pick<File, "name" | "size">) => ({
  fileName: safeUploadFileName(file.name, MEDIA_FILE_NAME_MAX_LENGTH),
  sizeBytes: file.size,
})

/** First message of the shared upload rules (type, size) for a chosen file, or null. The server checks again. */
export function audioFileError(file: Pick<File, "name" | "size">, locale: Locale): string | null {
  const { zodValidationMediaAudioFileName, zodValidationMediaAudioSize } = getMediaFieldValidation(locale)
  const { fileName, sizeBytes } = audioUploadRequest(file)
  const error =
    zodValidationMediaAudioFileName.safeParse(fileName).error ?? zodValidationMediaAudioSize.safeParse(sizeBytes).error
  return error?.issues[0]?.message ?? null
}
