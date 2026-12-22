// Translation namespace (file path under locales/<locale>/)
export const NS = "dashboard/overview"

/** Bar colors used when a spending category has no color of its own (theme tokens). */
export const CATEGORY_FALLBACK_BAR = ["bg-expense", "bg-needs", "bg-health", "bg-wants"] as const

/** Habit heatmap colors per level 0-3 (theme tokens). */
export const HEATMAP_LEVEL_CLASS = ["bg-border", "bg-heatmap-1", "bg-heatmap-2", "bg-heatmap-3"] as const
