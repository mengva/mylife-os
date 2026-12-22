import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"
import type { GoalStatusValue, ZodValidationCreateGoalInput } from "@/server/packages/schema/personal-growth"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type GoalsOutputs = inferRouterOutputs<AppRouter>["app"]["personalGrowth"]["goals"]

export type GoalStatus = GoalStatusValue
export type GoalDetail = GoalsOutputs["get"]
export type GoalProgressLog = GoalDetail["progressLogs"][number]

/** A goal from the list; the detail view adds its progress history. */
export type Goal = GoalsOutputs["list"][number] & { progressLogs?: GoalProgressLog[] }

/** Form values sent to create / update. */
export type GoalInput = Required<Omit<ZodValidationCreateGoalInput, "description" | "startDate" | "targetDate">> & {
    description: string | null
    startDate: string | null
    targetDate: string | null
}

export type GoalFilter = "ALL" | GoalStatus
