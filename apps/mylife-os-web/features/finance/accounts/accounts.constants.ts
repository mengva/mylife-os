import { Banknote, Building2, Landmark, PiggyBank, Smartphone, type LucideIcon } from "lucide-react"
import type { AccountType } from "@workspace/shared/schema/finance"

// Translation namespaces (file paths under locales/<locale>/)
export const NS = "finance/accounts"
export const COMMON_NS = "finance/common"

export const TRANSFERS_PAGE_SIZE = 10

export const ACCOUNT_TYPE_ICON: Record<AccountType, LucideIcon> = {
  CASH: Banknote,
  BANK: Landmark,
  E_WALLET: Smartphone,
  SAVINGS: PiggyBank,
  OTHER: Building2,
}
