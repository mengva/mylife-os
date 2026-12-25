import type { Locale } from "@workspace/shared/locale/common"
import { currencyDecimals } from "@workspace/shared/schema/finance"
import { createDateFormat, createNumberFormat } from "@/lib/i18n/intl-format"

// Formatting helpers shared by the finance features.

const NUMBER_LOCALE: Record<Locale, string> = { en: "en-US", lo: "lo-LA" }

/**
 * Currencies whose narrow symbol is the same as another one's: SGD, AUD... are "$" like USD, and JPY
 * is "¥" like CNY. They are written as "A$100", "SGD 100" or "JPY 100" instead.
 */
const CURRENCY_DISPLAY: Record<string, "symbol" | "code"> = {
  SGD: "symbol",
  BND: "symbol",
  HKD: "symbol",
  TWD: "symbol",
  AUD: "symbol",
  NZD: "symbol",
  CAD: "symbol",
  JPY: "code",
}

/**
 * Money with the decimals of its currency, only when there are any: "₭1,250,000", "$10.50", "$10".
 * Falls back to "1,250,000 XYZ" for unknown currencies.
 */
export function formatMoney(amount: number, locale: Locale, currencyCode = "LAK"): string {
  const decimals = Number.isInteger(amount) ? 0 : currencyDecimals(currencyCode)
  try {
    return createNumberFormat(NUMBER_LOCALE[locale], {
      style: "currency",
      currency: currencyCode,
      currencyDisplay: CURRENCY_DISPLAY[currencyCode] ?? "narrowSymbol",
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals,
    }).format(amount)
  } catch {
    return `${createNumberFormat(NUMBER_LOCALE[locale]).format(amount)} ${currencyCode}`
  }
}

/** Short money for stat cards, e.g. "₭1.2M". */
export function formatMoneyCompact(amount: number, locale: Locale): string {
  return createNumberFormat(NUMBER_LOCALE[locale], {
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
  return createDateFormat(NUMBER_LOCALE[locale], {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date)
}

/** Month name + year, e.g. "December 2026". */
export function formatMonth(year: number, month: number, locale: Locale): string {
  return createDateFormat(NUMBER_LOCALE[locale], { year: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, 1))
  )
}

/** Today's date in the user's timezone as "YYYY-MM-DD". */
export function todayDateOnly(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

// Moved to lib/toast; kept so existing imports keep working.
export { getApiErrorMessage } from "@/lib/toast/run-with-toast"
