import type { RouterOutputs } from "@/lib/trpc/types"
import type { DebtDirection, DebtStatus } from "@workspace/shared/schema/finance"

type DebtsOutputs = RouterOutputs["app"]["finance"]["debts"]

export type Debt = DebtsOutputs["list"]["items"][number]
export type DebtTotals = DebtsOutputs["list"]["totals"]
export type DebtDetail = DebtsOutputs["get"]
export type DebtPayment = DebtDetail["payments"][number]

export type DebtDirectionFilter = DebtDirection | "ALL"
export type DebtStatusFilter = DebtStatus | "ALL"
