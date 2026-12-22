"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { formatMonth } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../budgets.constants"
import type { BudgetPeriod } from "../budgets.types"
import { currentPeriod, shiftPeriod } from "../budgets.utils"

interface Props {
  period: BudgetPeriod
  onChange: (period: BudgetPeriod) => void
}

export function MonthSwitcher({ period, onChange }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const now = currentPeriod()
  const isCurrent = now.month === period.month && now.year === period.year

  return (
    <div className="flex items-center gap-1 rounded-xl bg-card p-1">
      <Button size="icon-sm" variant="ghost" onClick={() => onChange(shiftPeriod(period, -1))} aria-label={t("month.previous")}>
        <ChevronLeft className="size-4" />
      </Button>
      <span className="min-w-36 text-center text-sm font-semibold">{formatMonth(period.year, period.month, locale)}</span>
      <Button size="icon-sm" variant="ghost" onClick={() => onChange(shiftPeriod(period, 1))} aria-label={t("month.next")}>
        <ChevronRight className="size-4" />
      </Button>
      {!isCurrent && (
        <Button size="sm" variant="ghost" onClick={() => onChange(now)}>
          {t("month.current")}
        </Button>
      )}
    </div>
  )
}
