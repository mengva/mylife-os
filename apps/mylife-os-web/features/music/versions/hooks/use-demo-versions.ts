"use client"

import { useState } from "react"
import { DEMO_SONGS, buildDemoVersions, type DemoSongVersion } from "@/lib/music/music-demo-data"
import { todayDateOnly } from "../versions.utils"

const initialVersions = () =>
  Object.fromEntries(DEMO_SONGS.map((s) => [s.id, buildDemoVersions(s.id)])) as Record<string, DemoSongVersion[]>

/** Song versions kept in memory (demo data; a page reload resets it). */
export function useDemoVersions() {
  const [versionsBySong, setVersionsBySong] = useState(initialVersions)
  const [songId, setSongId] = useState(DEMO_SONGS[0]!.id)
  const [versionNumber, setVersionNumber] = useState(() => versionsBySong[DEMO_SONGS[0]!.id]!.length)
  const [compareWith, setCompareWith] = useState<number | null>(null)

  const versions = versionsBySong[songId] ?? []
  const current = versions.find((v) => v.versionNumber === versionNumber) ?? versions[versions.length - 1]!

  const selectSong = (id: string) => {
    setSongId(id)
    setVersionNumber(versionsBySong[id]?.length ?? 1)
    setCompareWith(null)
  }

  const selectVersion = (n: number) => {
    setVersionNumber(n)
    if (compareWith === n) setCompareWith(null)
  }

  const saveVersion = (lyrics: string, note: string) => {
    const next: DemoSongVersion = {
      versionNumber: versions.length + 1,
      lyrics,
      note,
      createdAt: todayDateOnly(),
    }
    setVersionsBySong((all) => ({ ...all, [songId]: [...(all[songId] ?? []), next] }))
    setVersionNumber(next.versionNumber)
    setCompareWith(null)
  }

  return {
    songId,
    versions,
    current,
    compareWith,
    versionCount: (id: string) => versionsBySong[id]?.length ?? 0,
    selectSong,
    selectVersion,
    setCompareWith,
    saveVersion,
  }
}
