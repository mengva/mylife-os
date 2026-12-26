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

/** First day of the user's current month as "YYYY-MM-DD". */
export const firstDayOfMonth = (): string => `${todayDateOnly().slice(0, 7)}-01`
