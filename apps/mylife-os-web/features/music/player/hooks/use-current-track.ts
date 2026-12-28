"use client"

import trpc from "@/lib/trpc/client"
import { usePlayerStore } from "../player.store"
import { withSongOfNow } from "../player.utils"

/** What plays, with its song as it is now and not as it was when the track was started. */
export function useCurrentTrack() {
  const track = usePlayerStore((state) => state.current)
  const { data: song } = trpc.app.music.songs.get.useQuery({ id: track?.song.id ?? "" }, { enabled: track !== null })
  return track ? { track: withSongOfNow(track, song), song } : { track: null, song: undefined }
}
