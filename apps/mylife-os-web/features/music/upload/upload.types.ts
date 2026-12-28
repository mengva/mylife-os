import type { AudioKind } from "@workspace/shared/schema/music"
import type { RouterOutputs } from "@/lib/trpc/types"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type MusicOutputs = RouterOutputs["app"]["music"]

export type RecentUpload = MusicOutputs["upload"]["recent"]["items"][number]

/** "rejected": the file breaks the upload rules and is never sent. "failed" can be tried again. */
export type UploadState = "waiting" | "uploading" | "done" | "failed" | "rejected"

export interface UploadQueueItem {
  id: number
  file: File
  /** 0–100 */
  progress: number
  state: UploadState
  /** Localized reason of a rejected or failed file. */
  error: string | null
  /** Set once the file is in storage, so trying again does not send it twice. */
  assetId: string | null
}

/** The part of a song the form needs; kept so the choice survives a new search. */
export interface UploadSong {
  id: string
  title: string
}

export interface UploadSettings {
  /** null = every file gets a new song of its own. */
  song: UploadSong | null
  /** "" = no specific version */
  versionId: string
  kind: AudioKind
  title: string
  isPrimary: boolean
}
