import { PREFERENCE_LOCALES, PREFERENCE_THEMES } from "@workspace/shared/schema/settings"
import type { Locale } from "@workspace/shared/locale/common"
import { THEME_TO_LOCAL, type LocalTheme } from "@/lib/theme/theme-values"
import type { RouterOutputs } from "@/lib/trpc/types"

type SavedPreferences = Pick<
  RouterOutputs["app"]["settings"]["preferences"]["get"],
  "locale" | "theme" | "updatedAt"
>

/**
 * The language and theme a user has saved. Empty when nothing was saved: the API then answers
 * with defaults, which the user never chose. An old value that is no option now is left out.
 */
export const savedAppearance = (saved: SavedPreferences): { locale?: Locale; theme?: LocalTheme } => {
  if (saved.updatedAt === null) return {}
  const theme = PREFERENCE_THEMES.find((value) => value === saved.theme)
  return {
    locale: PREFERENCE_LOCALES.find((value) => value === saved.locale),
    theme: theme && THEME_TO_LOCAL[theme],
  }
}
