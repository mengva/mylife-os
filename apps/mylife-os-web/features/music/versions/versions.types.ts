import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type MusicOutputs = inferRouterOutputs<AppRouter>["app"]["music"]

export type VersionSong = MusicOutputs["songs"]["list"]["items"][number]
export type SongVersion = MusicOutputs["versions"]["list"]["versions"][number]

export type VersionViewMode = "lyrics" | "compare"

/** One line of a lyrics diff: same, added or removed. */
export interface DiffLine {
  type: "same" | "added" | "removed"
  text: string
}
