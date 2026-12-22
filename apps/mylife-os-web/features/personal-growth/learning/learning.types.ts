import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type LearningOutputs = inferRouterOutputs<AppRouter>["app"]["personalGrowth"]["learning"]

export type LearningRecord = LearningOutputs["list"]["items"][number]
export type LearningOverview = LearningOutputs["overview"]
export type LearningWeek = LearningOverview["weekly"][number]
export type LearningTopicTotal = LearningOverview["byTopic"][number]
