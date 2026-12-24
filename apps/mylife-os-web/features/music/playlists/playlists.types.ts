import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type PlaylistsOutputs = inferRouterOutputs<AppRouter>["app"]["music"]["playlists"]

export type PlaylistSummary = PlaylistsOutputs["list"][number]
export type PlaylistDetail = PlaylistsOutputs["get"]
export type PlaylistSong = PlaylistSummary["coverSongs"][number]
