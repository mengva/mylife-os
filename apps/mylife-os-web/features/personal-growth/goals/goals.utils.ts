import { Goal } from "./goals.types"
import * as dates from "@/lib/dates/dates"

// "2026-11-29T00:00:00.000Z" -> "2026-11-29" (value for <input type="date">)
export const toDateInput = (v?: string | null) => (v ? v.slice(0, 10) : "")

// Whole days from the user's today to the given date. Negative = in the past.
export const daysUntil = (v: string) => dates.daysUntil(v.slice(0, 10))

export const isOverdue = (g: Goal) =>
    !!g.targetDate && g.status !== "COMPLETED" && g.status !== "CANCELLED" && daysUntil(g.targetDate) < 0

/** A start or target date (a calendar day). */
export const formatDate = (v: string | null | undefined) => (v ? dates.formatDateOnly(v.slice(0, 10)) : "—")
