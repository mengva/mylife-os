import { GOAL_STATUSES } from "@/server/packages/schema/personal-growth"
import type { GoalStatus } from "./goals.types"

// Namespace for this page's translations (same pattern as the sidebar namespace)
export const NS = "personal-growth/goals"

export const STATUSES: readonly GoalStatus[] = GOAL_STATUSES

// Theme tokens only, so badges follow the active palette and light/dark mode.
export const STATUS_STYLE: Record<GoalStatus, string> = {
    NOT_STARTED: "border border-border bg-muted text-muted-foreground",
    IN_PROGRESS: "bg-wants/20 text-foreground",
    COMPLETED: "bg-primary/10 text-primary",
    CANCELLED: "bg-destructive/10 text-destructive",
}
