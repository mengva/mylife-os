import {
  DEFAULT_PREFERENCES,
  PREFERENCE_DATE_FORMATS,
  PREFERENCE_TIMEZONES,
  PREFERENCE_WEEK_STARTS,
  type PreferenceDateFormatValue,
  type PreferenceTimezoneValue,
  type PreferenceWeekStartValue,
} from "@workspace/shared/schema/settings"

// The time zone, date format and first day of the week every page uses.
//
// They are kept here, and not in a React context, because dates are also written and compared in
// plain helpers (`*.utils.ts`). Only the signed-in layout sets them (use-date-settings.ts), before
// it renders a page. The server never renders those pages, so it always keeps the defaults.

export interface DateSettings {
  /** undefined = the time zone of the device. */
  timeZone: string | undefined
  dateFormat: PreferenceDateFormatValue
  /** 0 = Sunday, 1 = Monday, 6 = Saturday. */
  weekStartsOn: PreferenceWeekStartValue
}

export const DEFAULT_DATE_SETTINGS: DateSettings = {
  timeZone: undefined,
  dateFormat: DEFAULT_PREFERENCES.dateFormat,
  weekStartsOn: DEFAULT_PREFERENCES.weekStartsOn,
}

let current = DEFAULT_DATE_SETTINGS

export const getDateSettings = (): DateSettings => current

export const setDateSettings = (settings: DateSettings): void => {
  current = settings
}

interface SavedPreferences {
  timezone: string
  dateFormat: string
  weekStartsOn: number
  /** null = the user never saved any. */
  updatedAt: string | null
}

/** Saved preferences -> settings. A user who never saved any keeps the time zone of the device. */
export function toDateSettings(preferences: SavedPreferences | undefined): DateSettings {
  if (!preferences?.updatedAt) return DEFAULT_DATE_SETTINGS
  const { timeZone, dateFormat, weekStartsOn } = DEFAULT_DATE_SETTINGS
  return {
    timeZone: PREFERENCE_TIMEZONES.find((value) => value === preferences.timezone) ?? timeZone,
    dateFormat: PREFERENCE_DATE_FORMATS.find((value) => value === preferences.dateFormat) ?? dateFormat,
    weekStartsOn: PREFERENCE_WEEK_STARTS.find((value) => value === preferences.weekStartsOn) ?? weekStartsOn,
  }
}

/** Older names that browsers still report. */
const TIMEZONE_ALIASES: Record<string, PreferenceTimezoneValue> = {
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Etc/UTC": "UTC",
}

/** The time zone of the device when it can be chosen in the preferences. */
export function deviceTimezone(
  name = Intl.DateTimeFormat().resolvedOptions().timeZone
): PreferenceTimezoneValue | undefined {
  return TIMEZONE_ALIASES[name] ?? PREFERENCE_TIMEZONES.find((value) => value === name)
}
