import { addDays, dayKey, todayDateOnly } from "@/lib/dates/dates"
import type { HistoryDay, HistoryEntry } from "./history.types"

/** Groups listens (already newest first) by the user's calendar day. */
export function groupByDay(entries: HistoryEntry[]): HistoryDay[] {
  const days: HistoryDay[] = []
  for (const entry of entries) {
    const key = dayKey(entry.startedAt)
    const last = days[days.length - 1]
    if (last?.key === key) last.entries.push(entry)
    else days.push({ key, entries: [entry] })
  }
  return days
}

/** "today" / "yesterday" for the two latest calendar days, otherwise null (show the date). */
export function relativeDay(key: string, now = new Date()): "today" | "yesterday" | null {
  const today = todayDateOnly(now)
  if (key === today) return "today"
  return key === addDays(today, -1) ? "yesterday" : null
}
