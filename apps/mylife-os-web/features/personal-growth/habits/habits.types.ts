import type { RouterOutputs } from "@/lib/trpc/types"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type HabitsOutputs = RouterOutputs["app"]["personalGrowth"]["habits"]

export type HabitsOverview = HabitsOutputs["overview"]
export type Habit = HabitsOverview["habits"][number]
export type HabitHeatmapDay = HabitsOverview["heatmap"][number]
