import type { PlayerTrack } from "./player.types"

/** The track with the name and styles its song has now: they can be changed while it plays. */
export function withSongOfNow(track: PlayerTrack, song: { title: string; styles: string[] } | undefined): PlayerTrack {
  if (!song) return track
  return {
    ...track,
    // An audio file without a title of its own is called like its song.
    title: track.title === track.song.title ? song.title : track.title,
    song: { ...track.song, title: song.title, genre: song.styles.join(", ") || null },
  }
}

/** Second line of the player: the song (when it is not the title already) and its styles. */
export const trackSubtitle = ({ title, song }: PlayerTrack): string =>
  [title === song.title ? null : song.title, song.genre].filter(Boolean).join(" · ")
