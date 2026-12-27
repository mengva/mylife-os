import type { RouterOutputs } from "@/lib/trpc/types"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type PlaylistsOutputs = RouterOutputs["app"]["music"]["playlists"]

export type PlaylistSummary = PlaylistsOutputs["list"][number]
export type PlaylistDetail = PlaylistsOutputs["get"]
export type PlaylistSong = PlaylistSummary["coverSongs"][number]
