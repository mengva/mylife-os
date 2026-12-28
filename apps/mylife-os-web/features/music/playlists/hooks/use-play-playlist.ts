"use client"

import { useEffect, useMemo } from "react"
import { playerControls, usePlayerStore } from "@/features/music/player"
import type { PlaylistDetail } from "../playlists.types"
import { playlistQueue } from "../playlists.utils"

/** Plays a playlist, and keeps the player to its order while it is changed. */
export function usePlayPlaylist(playlist: PlaylistDetail) {
  const queue = useMemo(() => playlistQueue(playlist), [playlist])
  const isActive = usePlayerStore((state) => state.current !== null && state.queue?.id === playlist.id)
  // The same audio can play from the library: then it is not this playlist that plays.
  const currentId = usePlayerStore((state) => (state.queue?.id === playlist.id ? (state.current?.id ?? null) : null))
  const isPlaying = usePlayerStore((state) => state.isPlaying) && isActive

  useEffect(() => playerControls.setQueue(queue), [queue])

  return {
    currentId,
    isPlaying,
    /** From the first track, or play/pause when this playlist is the one that plays. */
    toggle: () => {
      const first = queue.tracks[0]
      if (isActive) playerControls.toggle()
      else if (first) playerControls.play(first, queue)
    },
    playTrack: (audioId: string) => {
      const track = queue.tracks.find(({ id }) => id === audioId)
      if (track) playerControls.play(track, queue)
    },
  }
}
