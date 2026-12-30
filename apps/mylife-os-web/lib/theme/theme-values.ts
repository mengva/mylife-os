import type { PreferenceThemeValue } from "@workspace/shared/schema/settings"

/** Theme saved in the account <-> the ThemeProvider's value. */
export const THEME_TO_LOCAL = { LIGHT: "light", DARK: "dark", SYSTEM: "system" } as const satisfies Record<
  PreferenceThemeValue,
  "light" | "dark" | "system"
>
export type LocalTheme = (typeof THEME_TO_LOCAL)[PreferenceThemeValue]

export const LOCAL_TO_THEME = { light: "LIGHT", dark: "DARK", system: "SYSTEM" } as const satisfies Record<
  LocalTheme,
  PreferenceThemeValue
>
