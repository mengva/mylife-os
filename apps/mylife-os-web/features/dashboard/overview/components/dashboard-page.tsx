"use client"

import { useState } from "react"
import { LayoutDashboard } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { Loading } from "@/components/common/loading"
import { CurrencySelect } from "@/components/finance/currency-select"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { GreetingCard } from "@/features/dashboard/greetings"
import { useDashboard } from "../hooks/use-dashboard"
import { NS } from "../overview.constants"
import type { DashboardPeriod } from "../overview.types"
import { thisMonthPeriod } from "../overview.utils"
import { BalanceHero } from "./balance-hero"
import { CashFlowChart } from "./cash-flow-chart"
import { CategoryBreakdown } from "./category-breakdown"
import { DashboardPeriodFilter } from "./dashboard-period-filter"
import { DayActivities } from "./day-activities"
import { HabitsPanel } from "./habits-panel"
import { RecentTransactions } from "./recent-transactions"
import { UpcomingPanel } from "./upcoming-panel"

export default function DashboardPage() {
  const { t } = useT(NS)
  // Default period: the 1st of this month through today.
  const [period, setPeriod] = useState<DashboardPeriod>(thisMonthPeriod)
  const [chosenCurrency, setChosenCurrency] = useState<string>()
  const { summary, isLoading, isFetching, isError, refetch } = useDashboard(period, chosenCurrency)
  // A new choice shows at once in the selector, while its amounts are still loading.
  const selectedCurrency = chosenCurrency ?? summary?.currencyCode

  return (
    <div>
      <GreetingCard />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-ink">{t("title")}</h1>
        <div className="flex flex-wrap items-end gap-2">
          {selectedCurrency && <CurrencySelect value={selectedCurrency} onChange={setChosenCurrency} saved={summary?.currencies} />}
          <DashboardPeriodFilter period={period} onApply={setPeriod} disabled={isFetching} />
        </div>
      </div>

      {isLoading ? (
        <Loading />
      ) : isError || !summary ? (
        <FinanceEmptyState
          icon={LayoutDashboard}
          title={t("error.load")}
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              {t("retry")}
            </Button>
          }
        />
      ) : (
        <div className={cn("transition-opacity", isFetching && "opacity-60")} aria-busy={isFetching}>
          <BalanceHero summary={summary} />

          <div className="mb-4 grid gap-4 xl:grid-cols-[1.7fr_1fr]">
            <CashFlowChart cashFlow={summary.cashFlow} range={summary.range} currencyCode={summary.currencyCode} />
            <CategoryBreakdown categories={summary.categories} currencyCode={summary.currencyCode} />
          </div>

          <div className="mb-4 grid gap-4 lg:grid-cols-3">
            <DayActivities activities={summary.activities} />
            <HabitsPanel habits={summary.habits} />
            <UpcomingPanel items={summary.upcoming} />
          </div>

          <RecentTransactions transactions={summary.recentTransactions} />
        </div>
      )}
    </div>
  )
}
