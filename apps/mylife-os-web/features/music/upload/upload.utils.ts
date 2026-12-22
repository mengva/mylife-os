import { ACCEPTED_AUDIO_EXTENSIONS, MAX_UPLOAD_BYTES } from "./upload.constants"
import type { UploadFileError } from "./upload.types"

/** Client-side check before a file enters the queue (the server must check again). */
export function validateAudioFile(file: Pick<File, "name" | "type" | "size">): UploadFileError | null {
  const isAudio = file.type.startsWith("audio/") || ACCEPTED_AUDIO_EXTENSIONS.test(file.name)
  if (!isAudio) return "notAudio"
  if (file.size > MAX_UPLOAD_BYTES) return "tooLarge"
  return null
}
