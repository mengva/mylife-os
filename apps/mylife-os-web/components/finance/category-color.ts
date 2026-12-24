import type { CategoryColorToken } from "@workspace/shared/schema/finance"

/**
 * Theme-token classes for category colors. Written out in full so Tailwind
 * generates them; every value follows the active palette and light/dark mode.
 */
export const CATEGORY_COLOR_CLASS: Record<CategoryColorToken, { soft: string; dot: string }> = {
  brand: { soft: "bg-brand/15 text-brand", dot: "bg-brand" },
  needs: { soft: "bg-needs/15 text-needs", dot: "bg-needs" },
  wants: { soft: "bg-wants/15 text-wants", dot: "bg-wants" },
  savings: { soft: "bg-savings/15 text-savings", dot: "bg-savings" },
  income: { soft: "bg-income/15 text-income", dot: "bg-income" },
  expense: { soft: "bg-expense/15 text-expense", dot: "bg-expense" },
  "accent-2": { soft: "bg-accent-2/15 text-accent-2", dot: "bg-accent-2" },
  health: { soft: "bg-health/15 text-health", dot: "bg-health" },
}

export const categoryColorClass = (token: CategoryColorToken | null | undefined) =>
  CATEGORY_COLOR_CLASS[token ?? "brand"]

/** Bucket colors (NEEDS / WANTS / SAVINGS / unassigned). */
export const BUCKET_COLOR_CLASS = {
  NEEDS: { soft: "bg-needs/15 text-needs", dot: "bg-needs", bar: "bg-needs" },
  WANTS: { soft: "bg-wants/15 text-wants", dot: "bg-wants", bar: "bg-wants" },
  SAVINGS: { soft: "bg-savings/15 text-savings", dot: "bg-savings", bar: "bg-savings" },
  UNASSIGNED: { soft: "bg-muted text-muted-foreground", dot: "bg-muted-foreground", bar: "bg-muted-foreground" },
} as const
