"use client"

import { cn } from "@workspace/ui/lib/utils"
import { formatMoney } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"

interface Props {
  amount: number
  currencyCode?: string
  /** income: "+" and income color; expense: "−" and expense color; plain: no sign. */
  tone?: "income" | "expense" | "plain"
  className?: string
}

export function MoneyText({ amount, currencyCode = "LAK", tone = "plain", className }: Props) {
  const locale = useAppLocale()
  const text = formatMoney(Math.abs(amount), locale, currencyCode)
  const sign = tone === "income" ? "+" : tone === "expense" ? "−" : amount < 0 ? "−" : ""
  return (
    <span
      className={cn(
        "tabular-nums",
        tone === "income" && "text-income",
        tone === "expense" && "text-expense",
        className
      )}
    >
      {sign}
      {text}
    </span>
  )
}
