import type { AudioKind, ListeningSource } from "@workspace/shared/schema/music"

/** An audio file with its song and the URL to play it from: a track of the library or of a playlist. */
export interface PlayerTrack {
  id: string
  title: string
  kind: AudioKind
  durationSeconds: number | null
  streamUrl: string
  song: { id: string; title: string; genre?: string | null }
}

/** The list that is played: "next" and "previous" go through its tracks. */
export interface PlayerQueue {
  /** Shown in the listening history. */
  source: ListeningSource
  /** The id of the playlist; the library has a fixed one. */
  id: string
  tracks: PlayerTrack[]
}
