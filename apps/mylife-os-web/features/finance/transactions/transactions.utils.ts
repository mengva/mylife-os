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

/** First day of the current month as "YYYY-MM-DD" (local time). */
export function firstDayOfMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`
}
