export type { DemoSongVersion } from "@/lib/music/music-demo-data"

export type VersionViewMode = "lyrics" | "compare"

/** One line of a lyrics diff: same, added or removed. */
export interface DiffLine {
  type: "same" | "added" | "removed"
  text: string
}
