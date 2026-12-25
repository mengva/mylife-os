import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"
import type { TransactionType } from "@workspace/shared/schema/finance"

type RecurringOutputs = inferRouterOutputs<AppRouter>["app"]["finance"]["recurring"]

export type RecurringItem = RecurringOutputs["list"][number]
export type RecurringLog = RecurringOutputs["history"]["items"][number]

export type RecurringTypeFilter = TransactionType | "ALL"

/** Where an item stands today. */
export type RecurringStatus = "OVERDUE" | "TODAY" | "UPCOMING" | "PAUSED" | "ENDED"

/** The due date the record dialog is open for. With `logId` it is an old one from the history. */
export interface RecordTarget {
  item: RecurringItem
  dueDate: string
  logId?: string
}
