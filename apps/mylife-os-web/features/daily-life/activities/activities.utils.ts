import { ACTIVITY_CATEGORY_COLORS } from "@workspace/shared/schema/daily-life"

const COLOR_TOKENS: readonly string[] = ACTIVITY_CATEGORY_COLORS

/**
 * CSS colour of a category. Colours are theme token names ("brand", "needs", ...)
 * rendered through the theme variables, so they follow the active palette and
 * light / dark mode.
 */
export const categoryColor = (color: string | null | undefined) =>
  color && COLOR_TOKENS.includes(color) ? `var(--color-${color})` : "var(--primary)"
