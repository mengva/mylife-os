"use client"

import { formatMoney } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"

interface Props {
  balances: { currencyCode: string; balance: number }[]
  /** Written large; the other currencies follow in a smaller line. */
  currencyCode: string
}

/** The balance of all accounts at the top of a page, per currency. */
export function HeroBalance({ balances, currencyCode }: Props) {
  const locale = useAppLocale()
  const main = balances.find((total) => total.currencyCode === currencyCode)?.balance ?? 0
  const others = balances.filter((total) => total.currencyCode !== currencyCode && total.balance !== 0)
  return (
    <>
      <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums md:text-5xl">{formatMoney(main, locale, currencyCode)}</p>
      {others.length > 0 && (
        <p className="mt-1.5 flex flex-wrap gap-x-4 text-lg font-semibold tabular-nums opacity-80">
          {others.map((total) => (
            <span key={total.currencyCode}>{formatMoney(total.balance, locale, total.currencyCode)}</span>
          ))}
        </p>
      )}
    </>
  )
}
