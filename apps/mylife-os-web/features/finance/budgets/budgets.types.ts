import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

type BudgetsOutputs = inferRouterOutputs<AppRouter>["app"]["finance"]["budgets"]

export type BudgetMonth = BudgetsOutputs["get"]
export type MonthlyBudget = NonNullable<BudgetMonth["budget"]>
export type CategoryBudget = BudgetMonth["categories"][number]
export type BudgetBucketActual = BudgetMonth["buckets"][number]

export interface BudgetPeriod {
  month: number
  year: number
}
