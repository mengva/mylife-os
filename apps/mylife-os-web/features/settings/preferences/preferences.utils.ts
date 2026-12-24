import { DEFAULT_PREFERENCES } from "@workspace/shared/schema/settings"
import type { Locale } from "@workspace/shared/locale/common"
import { CURRENCIES, DATE_FORMATS, LOCALES, THEMES, TIMEZONES, WEEK_STARTS } from "./preferences.constants"
import type { Preferences, PreferencesFormValues } from "./preferences.types"
import { createDateFormat } from "@/lib/i18n/intl-format"

/** Keeps a stored value only if it is still one of the options; otherwise the default. */
const pick = <T extends string | number>(options: readonly T[], value: unknown, fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback

/** Server preferences -> form values (old values outside the option lists fall back to defaults). */
export const toFormValues = (preferences: Preferences): PreferencesFormValues => ({
  currencyCode: pick(CURRENCIES, preferences.currencyCode, DEFAULT_PREFERENCES.currencyCode),
  locale: pick(LOCALES, preferences.locale, DEFAULT_PREFERENCES.locale),
  timezone: pick(TIMEZONES, preferences.timezone, DEFAULT_PREFERENCES.timezone),
  dateFormat: pick(DATE_FORMATS, preferences.dateFormat, DEFAULT_PREFERENCES.dateFormat),
  theme: pick(THEMES, preferences.theme, DEFAULT_PREFERENCES.theme),
  weekStartsOn: pick(WEEK_STARTS, preferences.weekStartsOn, DEFAULT_PREFERENCES.weekStartsOn),
})

/** Today's date written in a date format such as "DD/MM/YYYY". */
export const formatDateExample = (format: string | undefined, date = new Date()) => {
  if (!format) return ""
  const dd = String(date.getDate()).padStart(2, "0")
  const mm = String(date.getMonth() + 1).padStart(2, "0")
  return format.replace("DD", dd).replace("MM", mm).replace("YYYY", String(date.getFullYear()))
}

export const formatDateTime = (iso: string, locale: Locale) =>
  createDateFormat(locale === "lo" ? "lo-LA" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(iso)
  )
