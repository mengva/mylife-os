import type { RouterOutputs } from "@/lib/trpc/types"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type LibraryOutputs = RouterOutputs["app"]["music"]["library"]

export type LibraryTrack = LibraryOutputs["list"]["items"][number]
export type LibraryStats = LibraryOutputs["stats"]
export type ListeningHistoryEntry = LibraryOutputs["history"]["items"][number]

export type LibraryTab = "tracks" | "history"
