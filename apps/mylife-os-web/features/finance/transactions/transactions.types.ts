import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"
import type { TransactionType } from "@workspace/shared/schema/finance"

type TransactionsOutputs = inferRouterOutputs<AppRouter>["app"]["finance"]["transactions"]

export type Transaction = TransactionsOutputs["list"]["items"][number]
export type TransactionTotals = TransactionsOutputs["list"]["totals"]

/** Attaching receipts to one transaction: running, or what is left after a failure. */
export type AttachState = { kind: "busy"; message: string } | { kind: "failed"; message: string; files: File[] }

/** Filters shown above the list (page and limit are handled by the hook). */
export interface TransactionFilters {
  type: TransactionType | "ALL"
  accountId: string
  categoryId: string
  from: string
  to: string
  search: string
}
