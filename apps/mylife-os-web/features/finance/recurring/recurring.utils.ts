import { daysUntil } from "@/lib/finance/finance-format"
import { DUE_SOON_DAYS } from "./recurring.constants"
import type { RecurringItem, RecurringStatus } from "./recurring.types"

type Due = Pick<RecurringItem, "isActive" | "nextDueDate">

/** Where an item stands today, with the days until its next due date (negative = overdue). */
export function dueState(item: Due, now = new Date()): { status: RecurringStatus; days: number } {
  if (item.nextDueDate === null) return { status: "ENDED", days: 0 }
  const days = daysUntil(item.nextDueDate, now)
  if (!item.isActive) return { status: "PAUSED", days }
  return { status: days < 0 ? "OVERDUE" : days === 0 ? "TODAY" : "UPCOMING", days }
}

const GROUP_ORDER: Record<RecurringStatus, number> = { OVERDUE: 0, TODAY: 0, UPCOMING: 0, PAUSED: 1, ENDED: 2 }

/** Items still running first, by due date; then the paused and the ended ones. */
export const sortByDue = <T extends Due>(items: T[], now = new Date()): T[] =>
  [...items].sort(
    (a, b) =>
      GROUP_ORDER[dueState(a, now).status] - GROUP_ORDER[dueState(b, now).status] ||
      (a.nextDueDate ?? "").localeCompare(b.nextDueDate ?? "")
  )

export function countDue(items: Due[], now = new Date()) {
  const states = items.map((item) => dueState(item, now))
  return {
    overdue: states.filter((s) => s.status === "OVERDUE").length,
    soon: states.filter((s) => s.status === "TODAY" || (s.status === "UPCOMING" && s.days <= DUE_SOON_DAYS)).length,
    running: states.filter((s) => GROUP_ORDER[s.status] === 0).length,
  }
}
