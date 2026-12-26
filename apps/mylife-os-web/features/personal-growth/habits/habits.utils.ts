import type { Locale } from "@workspace/shared/locale/common"
import { createDateFormat, intlLocale } from "@/lib/i18n/intl-format"

/** "YYYY-MM-DD" -> short weekday, e.g. "Mon". */
export function weekdayShort(date: string, locale: Locale): string {
  return createDateFormat(intlLocale(locale, "en-GB"), { weekday: "short", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00.000Z`),
  )
}

/** "YYYY-MM-DD" -> e.g. "29 Nov 2026". */
export function formatDay(date: string, locale: Locale): string {
  return createDateFormat(intlLocale(locale, "en-GB"), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00.000Z`),
  )
}

/**
 * Heatmap cell colour: one hue (the brand colour) mixed into the tint surface,
 * light for few habits done, strong for all of them.
 */
export function heatColor(ratio: number | null): string {
  if (ratio === null) return "transparent"
  if (ratio === 0) return "var(--p-tint)"
  return `color-mix(in srgb, var(--p-brand) ${Math.round(20 + ratio * 80)}%, var(--p-tint))`
}
