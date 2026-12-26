import type { Locale } from "@workspace/shared/locale/common"
import { currencyDecimals, FINANCE_AMOUNT_DECIMALS } from "@workspace/shared/schema/finance"
import { createDateFormat, createNumberFormat } from "@/lib/i18n/intl-format"

// Formatting helpers shared by the finance features.

export const NUMBER_LOCALE: Record<Locale, string> = {
  en: "en-US",
  lo: "lo-LA",
  th: "th-TH-u-ca-gregory",
  zh: "zh-CN",
}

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
  return formatCurrency(amount, locale, currencyCode, { maximumFractionDigits: decimals, minimumFractionDigits: decimals })
}

function formatCurrency(amount: number, locale: Locale, currencyCode: string, options: Intl.NumberFormatOptions): string {
  try {
    return createNumberFormat(NUMBER_LOCALE[locale], {
      style: "currency",
      currency: currencyCode,
      currencyDisplay: CURRENCY_DISPLAY[currencyCode] ?? "narrowSymbol",
      ...options,
    }).format(amount)
  } catch {
    return `${createNumberFormat(NUMBER_LOCALE[locale]).format(amount)} ${currencyCode}`
  }
}

/**
 * One text per currency for a total that covers several ("₭500,000", "$20"), without the empty ones.
 * Nothing at all is written as 0 in `emptyCurrency`.
 */
export function formatMoneyTotals(totals: { amount: number; currencyCode: string }[], locale: Locale, emptyCurrency: string): string[] {
  const shown = totals.filter((total) => total.amount !== 0)
  if (shown.length === 0) return [formatMoney(0, locale, emptyCurrency)]
  return shown.map((total) => formatMoney(total.amount, locale, total.currencyCode))
}

/** Result of adding or subtracting amounts, without floating-point noise (0.3 - 0.1 = 0.2). */
export const roundAmount = (value: number): number => {
  const factor = 10 ** FINANCE_AMOUNT_DECIMALS
  return Math.round(value * factor) / factor + 0
}

/** Short money for stat cards and chart axes, e.g. "₭1.2M". Below a thousand the cents stay: "$0.25". */
export function formatMoneyCompact(amount: number, locale: Locale, currencyCode: string): string {
  const decimals = Math.abs(amount) < 1000 ? Math.max(1, currencyDecimals(currencyCode)) : 1
  return formatCurrency(amount, locale, currencyCode, { notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: decimals })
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

/** Whole days from today (local) until a "YYYY-MM-DD" date; negative when the date has passed. */
export function daysUntil(dateOnly: string, now = new Date()): number {
  const start = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const end = new Date(`${dateOnly}T00:00:00.000Z`).getTime()
  return Math.round((end - start) / 86_400_000)
}

// Moved to lib/toast; kept so existing imports keep working.
export { getApiErrorMessage } from "@/lib/toast/run-with-toast"
