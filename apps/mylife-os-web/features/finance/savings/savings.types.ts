import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

type SavingsOutputs = inferRouterOutputs<AppRouter>["app"]["finance"]["savings"]

export type SavingsGoal = SavingsOutputs["list"]["goals"][number]
export type SavingsTotals = SavingsOutputs["list"]["totals"]
export type SavingsGoalDetail = SavingsOutputs["get"]
export type SavingsContribution = SavingsGoalDetail["contributions"][number]

export type ContributionMode = "DEPOSIT" | "WITHDRAW"
