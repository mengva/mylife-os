import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"
import type { AuditActionValue } from "@/server/packages/schema/settings"

type ActivityHistoryOutputs = inferRouterOutputs<AppRouter>["app"]["settings"]["activityHistory"]

export type ActivityHistoryPageResult = ActivityHistoryOutputs["list"]
export type AuditEvent = ActivityHistoryPageResult["result"][number]
export type AuditEventDetail = ActivityHistoryOutputs["get"]
export type AuditAction = AuditActionValue

/** Filter values as typed in the form (dates are "YYYY-MM-DD" from <input type="date">). */
export interface ActivityHistoryFilters {
  search: string
  action: AuditAction | ""
  entity: string
  from: string
  to: string
}
