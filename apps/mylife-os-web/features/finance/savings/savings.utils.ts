/** Saved part of the target of one currency, in percent; 0 without a target. */
export const overallProgress = (total: { saved: number; target: number } | undefined): number =>
  total && total.target > 0 ? Math.round((total.saved / total.target) * 100) : 0

// Moved to lib/finance; kept so existing imports keep working.
export { daysUntil } from "@/lib/finance/finance-format"
