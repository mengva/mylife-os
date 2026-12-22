import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type LibraryOutputs = inferRouterOutputs<AppRouter>["app"]["music"]["library"]

export type LibraryTrack = LibraryOutputs["list"]["items"][number]
export type LibraryStats = LibraryOutputs["stats"]
export type ListeningHistoryEntry = LibraryOutputs["history"]["items"][number]

export type LibraryTab = "tracks" | "history"
