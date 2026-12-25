"use client"

import { BookOpen, PiggyBank, TrendingDown, TrendingUp } from "lucide-react"
import { useT } from "next-i18next/client"
import { FinanceStatCard } from "@/components/finance/finance-stat-card"
import { formatMoney } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../overview.constants"
import type { ReportSummary } from "../overview.types"
import { formatSignedPercent } from "../overview.utils"

export function ReportStatCards({ report }: { report: ReportSummary }) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const { currencyCode, current, change, savingsRate } = report.finance

  const vsPrevious = (value: number | null) =>
    value === null ? t("cards.noPrevious") : t("cards.vsPrevious", { value: formatSignedPercent(value, locale) })

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 print:grid-cols-4">
      <FinanceStatCard icon={TrendingUp} tone="income" label={t("cards.income")} value={formatMoney(current.income, locale, currencyCode)} hint={vsPrevious(change.income)} />
      <FinanceStatCard icon={TrendingDown} tone="expense" label={t("cards.expense")} value={formatMoney(current.expense, locale, currencyCode)} hint={vsPrevious(change.expense)} />
      <FinanceStatCard
        icon={PiggyBank}
        tone="savings"
        label={t("cards.net")}
        value={formatMoney(current.net, locale, currencyCode)}
        hint={savingsRate === null ? vsPrevious(change.net) : t("cards.savingsRate", { value: savingsRate })}
      />
      <FinanceStatCard
        icon={BookOpen}
        tone="brand"
        label={t("cards.journalStreak")}
        value={t("cards.days", { count: report.journal.streak })}
        hint={t("cards.journalEntries", { count: report.journal.entries })}
      />
    </div>
  )
}
