"use client"

import { PieChart } from "lucide-react"
import { useT } from "next-i18next/client"
import { BUCKET_COLOR_CLASS } from "@/components/finance/category-color"
import { formatMoney } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../overview.constants"
import type { ReportFinance } from "../overview.types"
import { share } from "../overview.utils"
import { ReportBarRow } from "./report-bar-row"
import { ReportSection } from "./report-section"

export function BudgetBuckets({ finance }: { finance: ReportFinance }) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const hasBudget = finance.plannedIncome !== null

  return (
    <ReportSection
      icon={PieChart}
      title={t("budget.title")}
      subtitle={hasBudget ? t("budget.plannedIncome", { amount: formatMoney(finance.plannedIncome ?? 0, locale) }) : t("budget.noBudget")}
    >
      <div className="space-y-4">
        {finance.buckets.map((bucket) => {
          const planned = bucket.planned
          const over = planned !== null && bucket.actual > planned
          // Without a plan, bars compare buckets with each other.
          const reference = planned ?? Math.max(...finance.buckets.map((b) => b.actual), 1)
          return (
            <ReportBarRow
              key={bucket.bucket}
              label={t(`budget.buckets.${bucket.bucket}`)}
              value={formatMoney(bucket.actual, locale)}
              percent={share(bucket.actual, reference)}
              barClass={over ? "bg-expense" : BUCKET_COLOR_CLASS[bucket.bucket].bar}
              dotClass={BUCKET_COLOR_CLASS[bucket.bucket].dot}
              hint={
                planned === null
                  ? undefined
                  : over
                    ? <span className="font-medium text-expense">{t("budget.over", { amount: formatMoney(bucket.actual - planned, locale), planned: formatMoney(planned, locale) })}</span>
                    : t("budget.ofPlan", { percent: share(bucket.actual, planned), planned: formatMoney(planned, locale) })
              }
            />
          )
        })}
        {finance.unassignedExpense > 0 && (
          <p className="text-xs text-muted-foreground">
            {t("budget.unassigned", { amount: formatMoney(finance.unassignedExpense, locale) })}
          </p>
        )}
      </div>
    </ReportSection>
  )
}
