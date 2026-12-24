import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"
import type { HistoryRange, ListenEndStatus } from "@workspace/shared/schema/music"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type HistoryOutputs = inferRouterOutputs<AppRouter>["app"]["music"]["history"]

export type HistoryEntry = HistoryOutputs["list"]["items"][number]
export type HistorySummary = HistoryOutputs["summary"]

export interface HistoryFilter {
  range: HistoryRange
  status?: ListenEndStatus
  search: string
}

/** The listens of one calendar day, newest first. */
export interface HistoryDay {
  /** Local calendar day, "2026-12-24". */
  key: string
  date: Date
  entries: HistoryEntry[]
}
