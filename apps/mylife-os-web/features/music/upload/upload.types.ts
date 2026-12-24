import type { AudioKind } from "@workspace/shared/schema/music"

export type UploadFileError = "tooLarge" | "notAudio"
export type UploadState = "waiting" | "uploading" | "done"

export interface UploadQueueItem {
  id: number
  name: string
  size: number
  /** 0–100 */
  progress: number
  state: UploadState
  error: UploadFileError | null
}

export interface UploadSettings {
  songId: string
  /** "" = no specific version */
  versionNumber: string
  kind: AudioKind
  title: string
  isPrimary: boolean
}

export interface RecentUpload {
  key: string
  title: string
  songId: string
  kind: AudioKind
  sizeBytes: number
}
