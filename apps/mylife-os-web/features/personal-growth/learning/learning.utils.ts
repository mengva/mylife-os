import type { Locale } from "@workspace/shared/locale/common"
import { createDateFormat, intlLocale } from "@/lib/i18n/intl-format"

/** "YYYY-MM-DD" -> e.g. "29 Nov". */
export function formatShortDate(date: string, locale: Locale): string {
  return createDateFormat(intlLocale(locale, "en-GB"), { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00.000Z`),
  )
}

export const share = (value: number, total: number) => (total > 0 ? Math.round((value / total) * 100) : 0)
