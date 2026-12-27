import type { RouterOutputs } from "@/lib/trpc/types"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type LearningOutputs = RouterOutputs["app"]["personalGrowth"]["learning"]

export type LearningRecord = LearningOutputs["list"]["items"][number]
export type LearningOverview = LearningOutputs["overview"]
export type LearningWeek = LearningOverview["weekly"][number]
export type LearningTopicTotal = LearningOverview["byTopic"][number]
