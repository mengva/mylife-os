import { DEFAULT_PREFERENCES } from "@workspace/shared/schema/settings"
import { CURRENCIES, DATE_FORMATS, TIMEZONES, WEEK_STARTS } from "./preferences.constants"
import type { AppearanceInUse, Preferences, PreferencesFormValues } from "./preferences.types"
import { deviceTimezone } from "@/lib/dates/date-settings"
import { todayDateOnly, writeDay } from "@/lib/dates/dates"

/** Keeps a stored value only if it is still one of the options; otherwise the default. */
const pick = <T extends string | number>(options: readonly T[], value: unknown, fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback

/**
 * Server preferences -> form values (old values outside the option lists fall back to defaults).
 * Nothing saved yet: the time zone of the device, which the pages use until then.
 * Language and theme are the ones in use, not the saved ones: a save applies them, so
 * saving another field would switch them.
 */
export const toFormValues = (preferences: Preferences, inUse: AppearanceInUse): PreferencesFormValues => ({
  currencyCode: pick(CURRENCIES, preferences.currencyCode, DEFAULT_PREFERENCES.currencyCode),
  locale: inUse.locale,
  timezone: pick(
    TIMEZONES,
    preferences.updatedAt === null ? deviceTimezone() : preferences.timezone,
    DEFAULT_PREFERENCES.timezone
  ),
  dateFormat: pick(DATE_FORMATS, preferences.dateFormat, DEFAULT_PREFERENCES.dateFormat),
  theme: inUse.theme,
  weekStartsOn: pick(WEEK_STARTS, preferences.weekStartsOn, DEFAULT_PREFERENCES.weekStartsOn),
})

/** Today's date written in a date format such as "DD/MM/YYYY". */
export const formatDateExample = (format: PreferencesFormValues["dateFormat"] | undefined, now = new Date()) =>
  format ? writeDay(todayDateOnly(now), format) : ""

export { formatDateTime } from "@/lib/dates/dates"
