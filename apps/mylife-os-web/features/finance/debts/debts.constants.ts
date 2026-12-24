import type { DebtStatus } from "@workspace/shared/schema/finance"

// Translation namespaces (file paths under locales/<locale>/)
export const NS = "finance/debts"
export const COMMON_NS = "finance/common"

export const DEBT_STATUS_CLASS: Record<DebtStatus, string> = {
  ACTIVE: "bg-primary/10 text-primary",
  PAID: "bg-income/15 text-income",
  CANCELLED: "bg-muted text-muted-foreground",
}
