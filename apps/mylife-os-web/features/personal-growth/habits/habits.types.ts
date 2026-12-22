import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type HabitsOutputs = inferRouterOutputs<AppRouter>["app"]["personalGrowth"]["habits"]

export type HabitsOverview = HabitsOutputs["overview"]
export type Habit = HabitsOverview["habits"][number]
export type HabitHeatmapDay = HabitsOverview["heatmap"][number]
