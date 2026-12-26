import type { Locale } from "@workspace/shared/locale/common"
import { createDateFormat } from "@/lib/i18n/intl-format"

const INTL_LOCALE: Record<Locale, string> = {
  en: "en-GB",
  lo: "lo-LA",
  th: "th-TH-u-ca-gregory",
  zh: "zh-CN",
}

/** Minutes -> "3h 20m" / "45m". */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

/** "YYYY-MM-DD" -> e.g. "29 Nov". */
export function formatShortDate(date: string, locale: Locale): string {
  return createDateFormat(INTL_LOCALE[locale], { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00.000Z`),
  )
}

/** "YYYY-MM-DD" -> e.g. "29 Nov 2026". */
export function formatLongDate(date: string, locale: Locale): string {
  return createDateFormat(INTL_LOCALE[locale], { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00.000Z`),
  )
}

export const share = (value: number, total: number) => (total > 0 ? Math.round((value / total) * 100) : 0)
