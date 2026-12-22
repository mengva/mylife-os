/** Whole days from today (local) until a "YYYY-MM-DD" date; negative when the date has passed. */
export function daysUntil(dateOnly: string): number {
  const today = new Date()
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  const end = new Date(`${dateOnly}T00:00:00.000Z`).getTime()
  return Math.round((end - start) / 86_400_000)
}
