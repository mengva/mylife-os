import type { Locale } from "@workspace/shared/locale/common"
import { todayDateOnly } from "@/lib/finance/finance-format"
import type { DashboardPeriod } from "./overview.types"
import { createDateFormat, createNumberFormat } from "@/lib/i18n/intl-format"

const INTL_LOCALE: Record<Locale, string> = {
  en: "en-US",
  lo: "lo-LA",
  th: "th-TH-u-ca-gregory",
  zh: "zh-CN",
}

const utcDate = (dateOnly: string) => new Date(`${dateOnly}T00:00:00.000Z`)

/** "2026-12-12" -> "2026/12/12" (the format the date inputs show). */
export const toInputDate = (dateOnly: string) => dateOnly.replace(/-/g, "/")

/** "YYYY-MM-DD" shifted by `days`. */
export function addDaysDateOnly(dateOnly: string, days: number): string {
  const date = utcDate(dateOnly)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** The 1st of the current month through today (user's timezone). */
export function thisMonthPeriod(): DashboardPeriod {
  const today = todayDateOnly()
  return { startDate: `${today.slice(0, 8)}01`, endDate: today }
}

/** The last 30 days, today included. */
export function last30DaysPeriod(): DashboardPeriod {
  const today = todayDateOnly()
  return { startDate: addDaysDateOnly(today, -29), endDate: today }
}

/** "YYYY-MM-DD" -> "Dec 12"; "YYYY-MM" -> "Dec 2026". */
export function formatChartKey(key: string, locale: Locale): string {
  const monthly = key.length === 7
  return createDateFormat(INTL_LOCALE[locale], {
    month: "short",
    ...(monthly ? { year: "numeric" } : { day: "numeric" }),
    timeZone: "UTC",
  }).format(utcDate(monthly ? `${key}-01` : key))
}

/** Day number and short month of a "YYYY-MM-DD" date, e.g. { day: "04", month: "Dec" }. */
export function dayAndMonth(dateOnly: string, locale: Locale) {
  return {
    day: dateOnly.slice(8, 10),
    month: createDateFormat(INTL_LOCALE[locale], { month: "short", timeZone: "UTC" }).format(utcDate(dateOnly)),
  }
}

/** Narrow weekday of a "YYYY-MM-DD" date, e.g. "M". */
export const formatWeekdayNarrow = (dateOnly: string, locale: Locale) =>
  createDateFormat(INTL_LOCALE[locale], { weekday: "narrow", timeZone: "UTC" }).format(utcDate(dateOnly))

/** ISO instant -> local "08:00". */
export const formatTime = (iso: string, locale: Locale) =>
  createDateFormat(INTL_LOCALE[locale], { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso))

/** Signed percentage, e.g. "+8.2%" / "−3%". */
export function formatSignedPercent(value: number, locale: Locale): string {
  const text = createNumberFormat(INTL_LOCALE[locale], { maximumFractionDigits: 1 }).format(Math.abs(value))
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${text}%`
}

/** Share of a total as a whole percentage (0 when the total is 0). */
export const share = (value: number, total: number) => (total > 0 ? Math.round((value / total) * 100) : 0)
