import { GoalStatus } from "../interface"

// Namespace for this page's translations (same pattern as the sidebar namespace)
export const NS = "app/personal-growth/goals/translation.goals"

export const STATUSES: GoalStatus[] = ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]

export const STATUS_STYLE: Record<GoalStatus, string> = {
    NOT_STARTED: "border bg-muted text-muted-foreground",
    IN_PROGRESS: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
    COMPLETED: "bg-primary/10 text-primary",
    CANCELLED: "bg-destructive/10 text-destructive",
}
