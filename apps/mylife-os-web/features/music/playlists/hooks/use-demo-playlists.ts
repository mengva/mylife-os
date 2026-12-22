"use client"

import { useState } from "react"
import { DEMO_PLAYLISTS } from "@/lib/music/music-demo-data"
import type { CreatePlaylistResult, DemoPlaylist } from "../playlists.types"

/** Playlist state kept in memory (demo data; a page reload resets it). */
export function useDemoPlaylists() {
  const [playlists, setPlaylists] = useState<DemoPlaylist[]>(() =>
    DEMO_PLAYLISTS.map((p) => ({ ...p, audioIds: [...p.audioIds] })),
  )
  const [selectedId, setSelectedId] = useState<string | null>(DEMO_PLAYLISTS[0]?.id ?? null)

  const selected = playlists.find((p) => p.id === selectedId) ?? null

  const updateSelected = (change: (p: DemoPlaylist) => DemoPlaylist) =>
    setPlaylists((list) => list.map((p) => (p.id === selectedId ? change(p) : p)))

  const create = (rawName: string): CreatePlaylistResult => {
    const name = rawName.trim()
    if (!name) return "empty"
    if (playlists.some((p) => p.name.toLowerCase() === name.toLowerCase())) return "duplicate"
    const id = `playlist-${Date.now()}`
    setPlaylists((list) => [...list, { id, name, description: "", audioIds: [] }])
    setSelectedId(id)
    return "created"
  }

  const removeSelected = () => {
    const rest = playlists.filter((p) => p.id !== selectedId)
    setPlaylists(rest)
    setSelectedId(rest[0]?.id ?? null)
  }

  /** Returns false when the audio is already in the playlist. */
  const addAudio = (audioId: string): boolean => {
    if (!selected || selected.audioIds.includes(audioId)) return false
    updateSelected((p) => ({ ...p, audioIds: [...p.audioIds, audioId] }))
    return true
  }

  const removeAt = (index: number) =>
    updateSelected((p) => ({ ...p, audioIds: p.audioIds.filter((_, i) => i !== index) }))

  const move = (index: number, direction: -1 | 1) =>
    updateSelected((p) => {
      const target = index + direction
      if (target < 0 || target >= p.audioIds.length) return p
      const ids = [...p.audioIds]
      ;[ids[index], ids[target]] = [ids[target]!, ids[index]!]
      return { ...p, audioIds: ids }
    })

  return { playlists, selected, select: setSelectedId, create, removeSelected, addAudio, removeAt, move }
}
