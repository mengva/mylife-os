/** Saved part of the target of one currency, in percent; 0 without a target. */
export const overallProgress = (total: { saved: number; target: number } | undefined): number =>
  total && total.target > 0 ? Math.round((total.saved / total.target) * 100) : 0

/** The account a new contribution starts with: the default one in the currency of the goal, so one amount is enough. */
export const contributionAccount = <T extends { isActive: boolean; isDefault: boolean; currencyCode: string }>(
  accounts: T[],
  currencyCode: string
): T | undefined => {
  const usable = accounts.filter((account) => account.isActive && account.currencyCode === currencyCode)
  return usable.find((account) => account.isDefault) ?? usable[0]
}

// Moved to lib/finance; kept so existing imports keep working.
export { daysUntil } from "@/lib/finance/finance-format"
