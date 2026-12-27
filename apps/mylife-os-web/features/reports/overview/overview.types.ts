import type { RouterOutputs } from "@/lib/trpc/types"

// Types inferred from the tRPC router output (single source of truth: the backend).
export type ReportSummary = RouterOutputs["app"]["reports"]["summary"]

export type ReportFinance = ReportSummary["finance"]
export type ReportTrendPoint = ReportFinance["trend"][number]
export type ReportCategorySpend = ReportFinance["categories"][number]
export type ReportBucket = ReportFinance["buckets"][number]
export type ReportHabits = ReportSummary["habits"]
export type ReportGoals = ReportSummary["goals"]
export type ReportMood = ReportSummary["mood"]
export type ReportSongs = ReportSummary["songs"]
export type ReportLearning = ReportSummary["learning"]
