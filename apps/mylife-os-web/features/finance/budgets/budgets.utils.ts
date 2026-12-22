import type { BudgetPeriod } from "./budgets.types"

export function currentPeriod(): BudgetPeriod {
  const now = new Date()
  return { month: now.getMonth() + 1, year: now.getFullYear() }
}

export function shiftPeriod({ month, year }: BudgetPeriod, delta: number): BudgetPeriod {
  const index = year * 12 + (month - 1) + delta
  return { year: Math.floor(index / 12), month: (index % 12) + 1 }
}

/** Spent / planned as 0-100 (can exceed 100 when over budget; callers clamp for the bar width). */
export function usagePercent(spent: number, planned: number): number {
  if (planned <= 0) return spent > 0 ? 100 : 0
  return Math.round((spent / planned) * 100)
}
