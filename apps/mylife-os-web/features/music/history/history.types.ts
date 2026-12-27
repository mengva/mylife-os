import type { RouterOutputs } from "@/lib/trpc/types"
import type { HistoryRange, ListenEndStatus } from "@workspace/shared/schema/music"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type HistoryOutputs = RouterOutputs["app"]["music"]["history"]

export type HistoryEntry = HistoryOutputs["list"]["items"][number]
export type HistorySummary = HistoryOutputs["summary"]

export interface HistoryFilter {
  range: HistoryRange
  status?: ListenEndStatus
  search: string
}

/** The listens of one calendar day, newest first. */
export interface HistoryDay {
  /** The user's calendar day, "2026-12-24". */
  key: string
  entries: HistoryEntry[]
}
