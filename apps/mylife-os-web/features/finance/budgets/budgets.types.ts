import type { RouterOutputs } from "@/lib/trpc/types"

type BudgetsOutputs = RouterOutputs["app"]["finance"]["budgets"]

export type BudgetMonth = BudgetsOutputs["get"]
export type MonthlyBudget = NonNullable<BudgetMonth["budget"]>
export type CategoryBudget = BudgetMonth["categories"][number]
export type BudgetBucketActual = BudgetMonth["buckets"][number]

export interface BudgetPeriod {
  month: number
  year: number
}
