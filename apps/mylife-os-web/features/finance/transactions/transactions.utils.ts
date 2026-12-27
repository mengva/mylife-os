import { todayDateOnly } from "@/lib/dates/dates"
import type { Transaction } from "./transactions.types"

/** Groups transactions (already sorted newest first) by their date. */
export function groupByDate(items: Transaction[]): { date: string; items: Transaction[] }[] {
  const groups: { date: string; items: Transaction[] }[] = []
  for (const item of items) {
    const last = groups[groups.length - 1]
    if (last && last.date === item.transactionAt) last.items.push(item)
    else groups.push({ date: item.transactionAt, items: [item] })
  }
  return groups
}

/**
 * Which chosen images can become receipts: those without a problem (`issueOf`), as many as there is
 * `room` for. `issue` is the first problem, to show below the picker.
 */
export function pickReceipts(
  chosen: File[],
  room: number,
  issueOf: (file: File) => string | null,
  limitMessage: string
): { files: File[]; issue: string | null } {
  const issues = chosen.map(issueOf)
  const accepted = chosen.filter((_, index) => issues[index] === null)
  const issue = issues.find((message) => message !== null) ?? (accepted.length > room ? limitMessage : null)
  return { files: accepted.slice(0, Math.max(0, room)), issue }
}

/** First day of the user's current month as "YYYY-MM-DD". */
export const firstDayOfMonth = (): string => `${todayDateOnly().slice(0, 7)}-01`
