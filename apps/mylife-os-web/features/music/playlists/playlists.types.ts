// Demo playlist shape (local state only until the playlists API exists).
export interface DemoPlaylist {
  id: string
  name: string
  description: string
  /** Audio ids in play order. */
  audioIds: string[]
}

export type CreatePlaylistResult = "created" | "empty" | "duplicate"
