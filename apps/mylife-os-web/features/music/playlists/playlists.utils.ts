import { demoAudio } from "@/lib/music/music-demo-data"
import type { DemoPlaylist } from "./playlists.types"

/** Total length of a playlist, in seconds. */
export const playlistDuration = (playlist: DemoPlaylist): number =>
  playlist.audioIds.reduce((sum, id) => sum + (demoAudio(id)?.durationSeconds ?? 0), 0)
