import { TRPCClientError } from "@trpc/client"
import type { Locale } from "@/server/packages/locale/common"

// Formatting helpers shared by the finance features.

const NUMBER_LOCALE: Record<Locale, string> = { en: "en-US", lo: "lo-LA" }

/** Whole-number money, e.g. "₭1,250,000". Falls back to "1,250,000 XYZ" for unknown currencies. */
export function formatMoney(amount: number, locale: Locale, currencyCode = "LAK"): string {
  try {
    return new Intl.NumberFormat(NUMBER_LOCALE[locale], {
      style: "currency",
      currency: currencyCode,
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${new Intl.NumberFormat(NUMBER_LOCALE[locale]).format(amount)} ${currencyCode}`
  }
}

/** Short money for stat cards, e.g. "₭1.2M". */
export function formatMoneyCompact(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[locale], {
    style: "currency",
    currency: "LAK",
    currencyDisplay: "narrowSymbol",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount)
}

/** "YYYY-MM-DD" -> localized date, e.g. "Dec 22, 2026". */
export function formatDateOnly(value: string | null | undefined, locale: Locale): string {
  if (!value) return ""
  const date = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(NUMBER_LOCALE[locale], {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date)
}

/** Month name + year, e.g. "December 2026". */
export function formatMonth(year: number, month: number, locale: Locale): string {
  return new Intl.DateTimeFormat(NUMBER_LOCALE[locale], { year: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, 1))
  )
}

/** Today's date in the user's timezone as "YYYY-MM-DD". */
export function todayDateOnly(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

/** Server error text (already localized by the API), or the fallback. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof TRPCClientError || error instanceof Error) return error.message || fallback
  return fallback
}
