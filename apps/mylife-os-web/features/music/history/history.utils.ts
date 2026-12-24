import type { HistoryDay, HistoryEntry } from "./history.types"

const pad = (n: number) => String(n).padStart(2, "0")

/** The calendar day of a moment in the browser's timezone, "2026-12-24". */
export const localDayKey = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

/** Groups listens (already newest first) by the user's calendar day. */
export function groupByDay(entries: HistoryEntry[]): HistoryDay[] {
  const days: HistoryDay[] = []
  for (const entry of entries) {
    const date = new Date(entry.startedAt)
    const key = localDayKey(date)
    const last = days[days.length - 1]
    if (last?.key === key) last.entries.push(entry)
    else days.push({ key, date, entries: [entry] })
  }
  return days
}

/** "today" / "yesterday" for the two latest calendar days, otherwise null (show the date). */
export function relativeDay(key: string, now = new Date()): "today" | "yesterday" | null {
  if (key === localDayKey(now)) return "today"
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  return key === localDayKey(yesterday) ? "yesterday" : null
}
