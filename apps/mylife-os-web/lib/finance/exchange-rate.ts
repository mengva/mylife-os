import type { Locale } from "@workspace/shared/locale/common"
import { createNumberFormat } from "@/lib/i18n/intl-format"
import { NUMBER_LOCALE } from "./finance-format"

interface Side {
  amount: number | null | undefined
  currencyCode: string
}

/**
 * The rate two entered amounts stand for, e.g. "1 USD = 21,500 LAK", with the currency that is worth
 * more on the left. Only shown to the user, never saved. Null for one currency or a missing amount.
 */
export function formatExchangeRate(a: Side, b: Side, locale: Locale): string | null {
  if (a.currencyCode === b.currencyCode || !((a.amount ?? 0) > 0) || !((b.amount ?? 0) > 0)) return null
  const [strong, weak] = b.amount! >= a.amount! ? [a, b] : [b, a]
  const rate = createNumberFormat(NUMBER_LOCALE[locale], { maximumSignificantDigits: 6 }).format(weak.amount! / strong.amount!)
  return `1 ${strong.currencyCode} = ${rate} ${weak.currencyCode}`
}
