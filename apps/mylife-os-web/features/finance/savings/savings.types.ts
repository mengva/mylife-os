import type { RouterOutputs } from "@/lib/trpc/types"

type SavingsOutputs = RouterOutputs["app"]["finance"]["savings"]

export type SavingsGoal = SavingsOutputs["list"]["goals"][number]
export type SavingsTotals = SavingsOutputs["list"]["totals"]
export type SavingsGoalDetail = SavingsOutputs["get"]
export type SavingsContribution = SavingsGoalDetail["contributions"][number]

export type ContributionMode = "DEPOSIT" | "WITHDRAW"
