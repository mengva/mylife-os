import type { PlayerQueue } from "@/features/music/player"
import type { PlaylistDetail } from "./playlists.types"

/** A playlist as the player wants it, in play order. */
export const playlistQueue = ({ id, tracks }: Pick<PlaylistDetail, "id" | "tracks">): PlayerQueue => ({
  source: "PLAYLIST",
  id,
  tracks: tracks.map(({ audioId, title, kind, durationSeconds, streamUrl, song }) => ({
    id: audioId,
    title,
    kind,
    durationSeconds,
    streamUrl,
    song: { id: song.id, title: song.title },
  })),
})
