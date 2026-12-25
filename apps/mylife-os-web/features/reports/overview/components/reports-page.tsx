"use client"

import { useState } from "react"
import { BarChart3, Printer } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { Loading } from "@/components/common/loading"
import { CurrencySelect } from "@/components/finance/currency-select"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { formatDateOnly } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { createDateFormat } from "@/lib/i18n/intl-format"
import { REPORT_PERIODS, type ReportPeriod } from "@workspace/shared/schema/reports"
import { useReport } from "../hooks/use-report"
import { NS } from "../overview.constants"
import { inclusiveEnd } from "../overview.utils"
import { BudgetBuckets } from "./budget-buckets"
import { CategorySpending } from "./category-spending"
import { GoalsReport } from "./goals-report"
import { HabitsReport } from "./habits-report"
import { IncomeExpenseChart } from "./income-expense-chart"
import { LearningReport } from "./learning-report"
import { MoodReport } from "./mood-report"
import { ReportStatCards } from "./report-stat-cards"
import { SongsReport } from "./songs-report"

const PERIOD_KEY: Record<ReportPeriod, string> = { month: "period.month", "six-months": "period.sixMonths" }

/** The fields of Date.toLocaleString(), which this label used before. */
const GENERATED_AT_FORMAT: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
}

export default function ReportsPage() {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [period, setPeriod] = useState<ReportPeriod>("month")
  const [chosenCurrency, setChosenCurrency] = useState<string>()
  const { report, isLoading, isFetching, isError, refetch } = useReport(period, chosenCurrency)
  // A new choice shows at once in the selector, while its amounts are still loading.
  const selectedCurrency = chosenCurrency ?? report?.finance.currencyCode

  const rangeText = report
    ? t("rangeLabel", {
      start: formatDateOnly(report.range.start, locale),
      end: formatDateOnly(inclusiveEnd(report.range.end), locale),
    })
    : undefined

  return (
    // Keep theme backgrounds when printing (browsers drop them by default).
    <div className="space-y-5 print:space-y-4 print:p-0 [print-color-adjust:exact]">
      <FinancePageHeader
        title={t("title")}
        subtitle={rangeText ? `${t("subtitle")} · ${rangeText}` : t("subtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {selectedCurrency && (
              <CurrencySelect value={selectedCurrency} onChange={setChosenCurrency} saved={report?.finance.currencies} />
            )}
            <div role="group" aria-label={t("period.label")} className="inline-flex rounded-xl border border-border bg-card p-1">
              {REPORT_PERIODS.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={period === value}
                  onClick={() => setPeriod(value)}
                  className={cn(
                    "h-8 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors",
                    period === value ? "bg-primary text-primary-foreground" : "hover:text-foreground",
                  )}
                >
                  {t(PERIOD_KEY[value])}
                </button>
              ))}
            </div>
            <Button variant="outline" onClick={() => window.print()} disabled={!report}>
              <Printer className="size-4" />
              {t("exportPdf")}
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <Loading />
      ) : isError || !report ? (
        <FinanceEmptyState
          icon={BarChart3}
          title={t("error.load")}
          action={<Button variant="outline" onClick={() => void refetch()}>{t("retry")}</Button>}
        />
      ) : (
        <div className={cn("space-y-5 transition-opacity", isFetching && "opacity-60")} aria-busy={isFetching}>
          <ReportStatCards report={report} />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 print:grid-cols-3">
            <div className="lg:col-span-2 print:col-span-2">
              <IncomeExpenseChart trend={report.finance.trend} currencyCode={report.finance.currencyCode} />
            </div>
            <CategorySpending categories={report.finance.categories} currencyCode={report.finance.currencyCode} />
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 print:grid-cols-2">
            <BudgetBuckets finance={report.finance} />
            <HabitsReport habits={report.habits} />
            <GoalsReport goals={report.goals} />
            <MoodReport mood={report.mood} />
            <SongsReport songs={report.songs} />
            <LearningReport learning={report.learning} />
          </div>

          <p className="hidden text-xs text-muted-foreground print:block">
            {t("generatedAt", { date: createDateFormat(locale === "lo" ? "lo-LA" : "en-US", GENERATED_AT_FORMAT).format(new Date(report.generatedAt)) })}
          </p>
        </div>
      )}
    </div>
  )
}
