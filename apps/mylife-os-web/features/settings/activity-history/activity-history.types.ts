import type { useT } from "next-i18next/client"
import type { RouterOutputs } from "@/lib/trpc/types"
import type { AuditActionValue } from "@workspace/shared/schema/settings"
import type { NS } from "./activity-history.constants"

type ActivityHistoryOutputs = RouterOutputs["app"]["settings"]["activityHistory"]

export type ActivityHistoryPageResult = ActivityHistoryOutputs["list"]
export type AuditEvent = ActivityHistoryPageResult["result"][number]
export type AuditEventDetail = ActivityHistoryOutputs["get"]
export type AuditAction = AuditActionValue
export type ActivityHistoryTranslate = ReturnType<typeof useT<typeof NS>>["t"]

/** Filter values as typed in the form (dates are "YYYY-MM-DD" from <input type="date">). */
export interface ActivityHistoryFilters {
  search: string
  action: AuditAction | ""
  entity: string
  from: string
  to: string
}
