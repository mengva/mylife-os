import type { Locale } from "@workspace/shared/locale/common"
import { createDateFormat, createNumberFormat } from "@/lib/i18n/intl-format"

const INTL_LOCALE: Record<Locale, string> = {
  en: "en-US",
  lo: "lo-LA",
  th: "th-TH-u-ca-gregory",
  zh: "zh-CN",
}

/** "YYYY-MM" -> short month name, e.g. "Dec". */
export function formatMonthShort(monthKey: string, locale: Locale): string {
  return createDateFormat(INTL_LOCALE[locale], { month: "short", timeZone: "UTC" }).format(
    new Date(`${monthKey}-01T00:00:00.000Z`),
  )
}

/** "YYYY-MM" -> month and year, e.g. "December 2026". */
export function formatMonthLong(monthKey: string, locale: Locale): string {
  return createDateFormat(INTL_LOCALE[locale], { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${monthKey}-01T00:00:00.000Z`),
  )
}

/** The day before an exclusive "YYYY-MM-DD" end date. */
export function inclusiveEnd(endExclusive: string): string {
  const date = new Date(`${endExclusive}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

/** Signed percentage, e.g. "+12.5%" / "−3%". */
export function formatSignedPercent(value: number, locale: Locale): string {
  const text = createNumberFormat(INTL_LOCALE[locale], { maximumFractionDigits: 1 }).format(Math.abs(value))
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${text}%`
}

export function formatNumber(value: number, locale: Locale): string {
  return createNumberFormat(INTL_LOCALE[locale]).format(value)
}

/** Minutes -> "3h 20m" / "45m". */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

/** Share of a total as a whole percentage (0 when the total is 0). */
export const share = (value: number, total: number) => (total > 0 ? Math.round((value / total) * 100) : 0)
