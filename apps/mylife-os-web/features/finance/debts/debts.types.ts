import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"
import type { DebtDirection, DebtStatus } from "@/server/packages/schema/finance"

type DebtsOutputs = inferRouterOutputs<AppRouter>["app"]["finance"]["debts"]

export type Debt = DebtsOutputs["list"]["items"][number]
export type DebtTotals = DebtsOutputs["list"]["totals"]
export type DebtDetail = DebtsOutputs["get"]
export type DebtPayment = DebtDetail["payments"][number]

export type DebtDirectionFilter = DebtDirection | "ALL"
export type DebtStatusFilter = DebtStatus | "ALL"
