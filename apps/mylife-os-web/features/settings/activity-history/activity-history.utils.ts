import type { Locale } from "@workspace/shared/locale/common"
import type { ActivityHistoryFilters, AuditAction } from "./activity-history.types"
import { createDateFormat } from "@/lib/i18n/intl-format"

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

export const formatDateTime = (iso: string, locale: Locale) =>
  createDateFormat(locale === "lo" ? "lo-LA" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(iso)
  )

/** Local "YYYY-MM-DD" -> ISO timestamp at the start or end of that local day. */
export const dayBoundaryToIso = (value: string, edge: "start" | "end") =>
  new Date(`${value}T${edge === "start" ? "00:00:00" : "23:59:59.999"}`).toISOString()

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
