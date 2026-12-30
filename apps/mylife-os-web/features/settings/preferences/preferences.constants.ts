import {
  PREFERENCE_CURRENCIES,
  PREFERENCE_DATE_FORMATS,
  PREFERENCE_LOCALES,
  PREFERENCE_THEMES,
  PREFERENCE_TIMEZONES,
  PREFERENCE_WEEK_STARTS,
  type PreferenceThemeValue,
} from "@workspace/shared/schema/settings"

// Namespace for this page's translations
export const NS = "settings/preferences"

export const CURRENCIES = PREFERENCE_CURRENCIES
export const LOCALES = PREFERENCE_LOCALES
export const TIMEZONES = PREFERENCE_TIMEZONES
export const DATE_FORMATS = PREFERENCE_DATE_FORMATS
export const THEMES = PREFERENCE_THEMES
export const WEEK_STARTS = PREFERENCE_WEEK_STARTS

/** Server theme value <-> the ThemeProvider's value. */
export const THEME_TO_LOCAL = { LIGHT: "light", DARK: "dark", SYSTEM: "system" } as const satisfies Record<
  PreferenceThemeValue,
  "light" | "dark" | "system"
>
export const LOCAL_TO_THEME = { light: "LIGHT", dark: "DARK", system: "SYSTEM" } as const satisfies Record<
  (typeof THEME_TO_LOCAL)[PreferenceThemeValue],
  PreferenceThemeValue
>
