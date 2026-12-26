// Date and number formatting that gives the same text on the server and in every browser.
//
// Chrome ships no Lao locale data: `Intl.DateTimeFormat("lo-LA")` falls back to English there
// ("Jan 15, 2027"), while Node, Safari and Firefox write Lao ("15 ມ.ກ. 2027"). A Lao date formatted
// during server rendering then differs from the browser (a hydration error), and Lao users of
// Chrome see English dates. Lao is formatted here with its own names in the CLDR Lao patterns;
// other languages keep using Intl. Lao numbers use "," for thousands and "." for decimals
// ("₭1,250,000", "12.5"), as Chrome shows them, so every browser shows the same.

import type { Locale } from "@workspace/shared/locale/common"
import { getDateSettings } from "@/lib/dates/date-settings"

/** Thai dates use the Gregorian year (2027), like the other languages, not the Buddhist one (2570). */
const INTL_LOCALES: Record<Exclude<Locale, "en">, string> = {
  lo: "lo-LA",
  th: "th-TH-u-ca-gregory",
  zh: "zh-CN",
}

/** The Intl name of a UI language. English is "en-US" (Jan 15, 2027) unless "en-GB" (15 Jan 2027) is asked. */
export const intlLocale = (locale: Locale, english: "en-US" | "en-GB" = "en-US"): string =>
  locale === "en" ? english : INTL_LOCALES[locale]

/** The subset of Intl.DateTimeFormat that the app uses. */
export interface DateFormatter {
  format(date?: Date | number): string
}

/** The subset of Intl.NumberFormat that the app uses. */
export interface NumberFormatter {
  format(value: number): string
}

const isLao = (locale: string) => locale === "lo" || locale.startsWith("lo-")

const LAO_MONTHS_LONG = [
  "ມັງກອນ", "ກຸມພາ", "ມີນາ", "ເມສາ", "ພຶດສະພາ", "ມິຖຸນາ",
  "ກໍລະກົດ", "ສິງຫາ", "ກັນຍາ", "ຕຸລາ", "ພະຈິກ", "ທັນວາ",
] as const
const LAO_MONTHS_SHORT = [
  "ມ.ກ.", "ກ.ພ.", "ມ.ນ.", "ມ.ສ.", "ພ.ພ.", "ມິ.ຖ.",
  "ກ.ລ.", "ສ.ຫ.", "ກ.ຍ.", "ຕ.ລ.", "ພ.ຈ.", "ທ.ວ.",
] as const
/** Sunday first, like Date.getUTCDay(). */
const LAO_WEEKDAYS_LONG = ["ວັນອາທິດ", "ວັນຈັນ", "ວັນອັງຄານ", "ວັນພຸດ", "ວັນພະຫັດ", "ວັນສຸກ", "ວັນເສົາ"] as const
const LAO_WEEKDAYS_SHORT = ["ອາທິດ", "ຈັນ", "ອັງຄານ", "ພຸດ", "ພະຫັດ", "ສຸກ", "ເສົາ"] as const
const LAO_WEEKDAYS_NARROW = ["ອາ", "ຈ", "ອ", "ພ", "ພຫ", "ສຸ", "ສ"] as const

/**
 * What `dateStyle` / `timeStyle` mean in the CLDR Lao patterns. The time styles write the hour
 * without a leading zero ("9:05"); asked field by field it always has two digits ("09:05").
 */
const expandStyles = (options: Intl.DateTimeFormatOptions): Intl.DateTimeFormatOptions & { shortHour?: boolean } => {
  const { dateStyle, timeStyle, ...rest } = options
  const date: Intl.DateTimeFormatOptions =
    dateStyle === "full"
      ? { weekday: "long", day: "numeric", month: "long", year: "numeric" }
      : dateStyle === "long"
        ? { day: "numeric", month: "long", year: "numeric" }
        : dateStyle === "medium"
          ? { day: "numeric", month: "short", year: "numeric" }
          : dateStyle === "short"
            ? { day: "numeric", month: "numeric", year: "2-digit" }
            : {}
  const time: Intl.DateTimeFormatOptions =
    timeStyle === "short"
      ? { hour: "numeric", minute: "2-digit" }
      : timeStyle === "medium" || timeStyle === "long" || timeStyle === "full"
        ? { hour: "numeric", minute: "2-digit", second: "2-digit" }
        : {}
  return { ...rest, ...date, ...time, shortHour: Boolean(timeStyle) }
}

const pad2 = (value: number) => String(value).padStart(2, "0")

/** Calendar and clock fields of a moment in a time zone (the browser's when none is given). */
export const dateFieldsOf = (date: Date, timeZone: string | undefined) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value ?? 0)
  const year = get("year")
  const month = get("month")
  const day = get("day")
  return {
    year,
    month,
    day,
    hour: get("hour") % 24,
    minute: get("minute"),
    second: get("second"),
    weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay(),
  }
}

const laoDateFormat = (options: Intl.DateTimeFormatOptions): DateFormatter => {
  const o = expandStyles(options)
  const hasDate = o.weekday || o.day || o.month || o.year
  const hasTime = o.hour || o.minute || o.second
  // Like Intl: no field asked means the numeric date.
  const fields: Intl.DateTimeFormatOptions = hasDate || hasTime ? o : { ...o, day: "numeric", month: "numeric", year: "numeric" }

  return {
    format(input = Date.now()) {
      const date = typeof input === "number" ? new Date(input) : input
      if (Number.isNaN(date.getTime())) throw new RangeError("Invalid time value")
      const f = dateFieldsOf(date, fields.timeZone)

      let datePart: string
      if (fields.month === "numeric" || fields.month === "2-digit") {
        // CLDR Lao numeric date: d/M/y
        const year = fields.year === "2-digit" ? pad2(f.year % 100) : String(f.year)
        datePart = [fields.day && String(f.day), String(f.month), fields.year && year].filter(Boolean).join("/")
      } else {
        const monthName =
          fields.month === "long" ? LAO_MONTHS_LONG[f.month - 1] : fields.month ? LAO_MONTHS_SHORT[f.month - 1] : ""
        datePart = [fields.day && String(f.day), monthName, fields.year && String(f.year)].filter(Boolean).join(" ")
      }
      if (fields.weekday) {
        const names =
          fields.weekday === "long" ? LAO_WEEKDAYS_LONG : fields.weekday === "narrow" ? LAO_WEEKDAYS_NARROW : LAO_WEEKDAYS_SHORT
        const weekday = names[f.weekday]
        // "ວັນອັງຄານ, 5 ມັງກອນ 2027" but "ອັງຄານ 5 ມ.ກ." (CLDR Lao: comma only before a full date).
        datePart = datePart ? `${weekday}${fields.year ? "," : ""} ${datePart}` : weekday ?? ""
      }

      const timeFields: string[] = []
      if (fields.hour) timeFields.push(o.shortHour ? String(f.hour) : pad2(f.hour))
      if (fields.minute) timeFields.push(pad2(f.minute))
      if (fields.second) timeFields.push(pad2(f.second))
      const timePart = timeFields.join(":")

      return [datePart, timePart].filter(Boolean).join(", ")
    },
  }
}

/**
 * Like `new Intl.DateTimeFormat(locale, options)`, but Lao ("lo", "lo-LA") gives the same text
 * on the server and in every browser. Other locales are passed to Intl unchanged.
 * Without a `timeZone` the time zone of the user's preferences is used.
 */
export function createDateFormat(locale: string, options: Intl.DateTimeFormatOptions = {}): DateFormatter {
  const zoned = { timeZone: getDateSettings().timeZone, ...options }
  return isLao(locale) ? laoDateFormat(zoned) : new Intl.DateTimeFormat(locale, zoned)
}

/** Lao words for the compact suffixes ("₭1.3 ລ້ານ"). */
const LAO_COMPACT_UNITS: Record<string, string> = { K: "ພັນ", M: "ລ້ານ", B: "ຕື້", T: "ລ້ານລ້ານ" }

/**
 * Like `new Intl.NumberFormat(locale, options)`. Lao uses the en-US digits and separators
 * ("1,250,000", "12.5"); compact numbers get Lao units ("₭1.3 ລ້ານ").
 */
export function createNumberFormat(locale: string, options: Intl.NumberFormatOptions = {}): NumberFormatter {
  if (!isLao(locale)) return new Intl.NumberFormat(locale, options)
  const english = new Intl.NumberFormat("en-US", options)
  if (options.notation !== "compact") return english
  return {
    format(value: number) {
      return english
        .formatToParts(value)
        .map((part) => (part.type === "compact" ? ` ${LAO_COMPACT_UNITS[part.value] ?? part.value}` : part.value))
        .join("")
    },
  }
}
