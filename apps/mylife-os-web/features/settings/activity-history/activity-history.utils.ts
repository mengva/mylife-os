import type { ActivityHistoryFilters, ActivityHistoryTranslate, AuditAction } from "./activity-history.types"
import { addDays, momentOf } from "@/lib/dates/dates"

export const EMPTY_FILTERS: ActivityHistoryFilters = { search: "", action: "", entity: "", from: "", to: "" }

export const actionVariant = (action: AuditAction) => {
  switch (action) {
    case "DELETE":
      return "destructive" as const
    case "UPDATE":
      return "secondary" as const
    default:
      return "default" as const
  }
}

/** The kind of record in words. The server may record a kind that has no text here yet: that shows its own name. */
export const entityName = (entity: string, t: ActivityHistoryTranslate) => t(`entityName.${entity}`, { defaultValue: entity })

export { formatDateTime } from "@/lib/dates/dates"

/** "YYYY-MM-DD" -> the first or last moment of that day for the user. */
export const dayBoundaryToIso = (value: string, edge: "start" | "end") =>
  edge === "start" ? momentOf(value) : new Date(Date.parse(momentOf(addDays(value, 1))) - 1).toISOString()

/** Both dates set and the start after the end. */
export const isRangeInvalid = (filters: Pick<ActivityHistoryFilters, "from" | "to">) =>
  Boolean(filters.from && filters.to && filters.from > filters.to)

export const hasFilters = (filters: ActivityHistoryFilters) => Object.values(filters).some((value) => value !== "")

/** Readable value for the details dialog. */
export const displayValue = (value: unknown, empty: string) => {
  if (value === undefined || value === null || value === "") return empty
  if (typeof value === "string") return value
  return JSON.stringify(value, null, 2)
}
