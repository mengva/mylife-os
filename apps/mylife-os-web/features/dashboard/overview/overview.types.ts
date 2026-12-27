import type { RouterOutputs } from "@/lib/trpc/types"

// Types inferred from the tRPC router output (single source of truth: the backend).
export type DashboardSummary = RouterOutputs["app"]["dashboard"]["summary"]

export type DashboardBucket = DashboardSummary["buckets"][number]
export type DashboardCashFlow = DashboardSummary["cashFlow"]
export type DashboardCategory = DashboardSummary["categories"][number]
export type DashboardActivities = DashboardSummary["activities"]
export type DashboardHabits = DashboardSummary["habits"]
export type DashboardUpcomingItem = DashboardSummary["upcoming"][number]
export type DashboardTransaction = DashboardSummary["recentTransactions"][number]

/** Applied dashboard period, both dates "YYYY-MM-DD" (inclusive). */
export interface DashboardPeriod {
  startDate: string
  endDate: string
}
