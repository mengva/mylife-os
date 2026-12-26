import type { Locale } from "@workspace/shared/locale/common"
import type { PreferenceDateFormatValue } from "@workspace/shared/schema/settings"
import { createDateFormat, dateFieldsOf, intlLocale } from "@/lib/i18n/intl-format"
import { getDateSettings } from "./date-settings"

// Calendar days and clock times in the user's time zone, date format and week (date-settings.ts).
// A calendar day is always a "YYYY-MM-DD" text: it has no time zone and sorts by date.

const DAY_MS = 86_400_000
const MINUTE_MS = 60_000

const pad = (value: number) => String(value).padStart(2, "0")

const utcDate = (day: string) => new Date(`${day}T00:00:00.000Z`)

const toDate = (moment: string | Date) => (typeof moment === "string" ? new Date(moment) : moment)

// ---------------------------------------------------------------------------
// Moments <-> the user's calendar and clock
// ---------------------------------------------------------------------------

/** The user's calendar day of a moment, as "YYYY-MM-DD". */
export function dayKey(moment: string | Date): string {
  const { year, month, day } = dateFieldsOf(toDate(moment), getDateSettings().timeZone)
  return `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`
}

/** The user's clock at a moment, as "HH:mm". */
export function clockTime(moment: string | Date): string {
  const { hour, minute } = dateFieldsOf(toDate(moment), getDateSettings().timeZone)
  return `${pad(hour)}:${pad(minute)}`
}

/** Today for the user, as "YYYY-MM-DD". */
export const todayDateOnly = (now: Date = new Date()): string => dayKey(now)

/** Minutes from the user's clock to UTC, with the sign of `Date.getTimezoneOffset()` (Laos = -420). */
export function timezoneOffset(now: Date = new Date()): number {
  const f = dateFieldsOf(now, getDateSettings().timeZone)
  const clock = Date.UTC(f.year, f.month - 1, f.day, f.hour, f.minute, f.second)
  return Math.round((now.getTime() - clock) / MINUTE_MS) || 0 // never -0
}

/** The moment the user's clock shows `time` ("HH:mm") on `day`, as an ISO text. */
export function momentOf(day: string, time = "00:00"): string {
  const asUtc = Date.parse(`${day}T${time}:00.000Z`)
  const guess = asUtc + timezoneOffset(new Date(asUtc)) * MINUTE_MS
  // Close to a clock change the offset of the guess is the right one.
  return new Date(asUtc + timezoneOffset(new Date(guess)) * MINUTE_MS).toISOString()
}

// ---------------------------------------------------------------------------
// Calendar days
// ---------------------------------------------------------------------------

/** `day` moved by whole days. */
export const addDays = (day: string, days: number): string =>
  new Date(utcDate(day).getTime() + days * DAY_MS).toISOString().slice(0, 10)

/** First day of the week that contains `day`, for the user's week. */
export const startOfWeek = (day: string): string =>
  addDays(day, -((utcDate(day).getUTCDay() - getDateSettings().weekStartsOn + 7) % 7))

/** Whole days from today until `day`; negative when it has passed. */
export const daysUntil = (day: string, now: Date = new Date()): number =>
  Math.round((utcDate(day).getTime() - utcDate(todayDateOnly(now)).getTime()) / DAY_MS)

// ---------------------------------------------------------------------------
// Texts
// ---------------------------------------------------------------------------

/** "2026-12-22" written in a date format, e.g. "22/12/2026". */
export const writeDay = (day: string, format: PreferenceDateFormatValue): string =>
  format.replace("DD", day.slice(8, 10)).replace("MM", day.slice(5, 7)).replace("YYYY", day.slice(0, 4))

/** A calendar day in the user's date format; "" without one, and anything that is not a day as it is. */
export function formatDateOnly(day: string | null | undefined): string {
  if (!day) return ""
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? writeDay(day, getDateSettings().dateFormat) : day
}

/** The user's calendar day of a moment, in the user's date format. */
export const formatMomentDay = (iso: string): string => formatDateOnly(dayKey(iso))

/** Day and time of a moment, e.g. "22/12/2026, 2:05 PM". British English writes "14:05". */
export const formatDateTime = (iso: string, locale: Locale, english?: "en-US" | "en-GB"): string =>
  `${formatMomentDay(iso)}, ${createDateFormat(intlLocale(locale, english), { timeStyle: "short" }).format(new Date(iso))}`

/** Weekday name and date, e.g. "Tuesday 22/12/2026". */
export const formatDayHeading = (day: string, locale: Locale): string =>
  `${createDateFormat(intlLocale(locale), { weekday: "long", timeZone: "UTC" }).format(utcDate(day))} ${formatDateOnly(day)}`

/**
 * Parts of a calendar day in the UI language, for labels that are not a full date
 * (weekday names, "22 Dec", "December 2026").
 */
export const formatDayParts = (
  day: string,
  locale: Locale,
  parts: Pick<Intl.DateTimeFormatOptions, "weekday" | "day" | "month" | "year">
): string => createDateFormat(intlLocale(locale, "en-GB"), { ...parts, timeZone: "UTC" }).format(utcDate(day))
