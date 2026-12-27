"use client"

import Link from "next/link"
import { ArrowLeftRight, BookUser, CalendarSync, CreditCard, HandCoins, PiggyBank, Plus, Tags, Target, Wallet } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { BUDGET_BUCKETS } from "@workspace/shared/schema/finance"
import { cn } from "@workspace/ui/lib/utils"
import { Loading } from "@/components/common/loading"
import { BUCKET_COLOR_CLASS } from "@/components/finance/category-color"
import { CurrencySelect } from "@/components/finance/currency-select"
import { FinanceStatCard } from "@/components/finance/finance-stat-card"
import { HeroBalance } from "@/components/finance/hero-balance"
import { formatMoney, formatMoneyTotals, formatMonth } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { overallProgress } from "@/features/finance/savings"
import { TransactionRow } from "@/features/finance/transactions"
import { useFinanceOverview } from "../hooks/use-finance-overview"
import { COMMON_NS, NS } from "../overview.constants"

const QUICK_LINKS = [
  { href: "/finance/transactions", key: "transactions", icon: ArrowLeftRight },
  { href: "/finance/accounts", key: "accounts", icon: Wallet },
  { href: "/finance/categories", key: "categories", icon: Tags },
  { href: "/finance/budgets", key: "budgets", icon: Target },
  { href: "/finance/savings", key: "savings", icon: PiggyBank },
  { href: "/finance/recurring", key: "recurring", icon: CalendarSync },
  { href: "/finance/debts", key: "debts", icon: CreditCard },
  { href: "/finance/contacts", key: "contacts", icon: BookUser },
] as const

export default function FinanceOverviewPage() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const { data, selectedCurrency, setCurrency, isLoading, isFetching, isError, refetch } = useFinanceOverview()

  if (isError) {
    return (
      <div className="p-4 md:p-6">
        <div className="rounded-2xl bg-card p-6 text-center">
          <p className="mb-3 text-sm text-destructive">{tc("loadError")}</p>
          <Button variant="outline" onClick={() => refetch()}>
            {tc("actions.retry")}
          </Button>
        </div>
      </div>
    )
  }
  if (isLoading || !data) return <Loading />

  const { month, currencyCode } = data
  const totalsText = (totals: { amount: number; currencyCode: string }[]) => formatMoneyTotals(totals, locale, currencyCode)
  const bucketTotal = month.byBucket.reduce((sum, b) => sum + b.amount, 0)
  const bucketShare = BUDGET_BUCKETS.map((bucket) => {
    const amount = month.byBucket.find((b) => b.bucket === bucket)?.amount ?? 0
    return { bucket, amount, percent: bucketTotal > 0 ? Math.round((amount / bucketTotal) * 100) : 0 }
  })
  // Amounts in different currencies are not added, so each currency has its own percentage.
  const goals = data.savings.filter((total) => total.target > 0)
  const savingsHint =
    goals.length > 1
      ? goals.map((total) => `${total.currencyCode} ${overallProgress(total)}%`).join(" · ")
      : goals[0] && t("stats.savingsHint", { percent: overallProgress(goals[0]) })

  return (
    <div className={cn("space-y-5 transition-opacity", isFetching && "opacity-60")} aria-busy={isFetching}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="text-muted-foreground">{formatMonth(month.year, month.month, locale)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CurrencySelect value={selectedCurrency ?? currencyCode} onChange={setCurrency} saved={data.currencies} />
          <Link href="/finance/transactions" className={buttonVariants()}>
            <Plus className="size-4" />
            {t("addTransaction")}
          </Link>
        </div>
      </div>

      {/* Hero: palette-driven sidebar surface with wave tokens */}
      <section className="relative overflow-hidden rounded-[20px] bg-sidebar px-5 py-6 text-sidebar-foreground">
        <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 w-full opacity-80" viewBox="0 0 800 160" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 70 C130 20 260 120 400 70 S670 20 800 70 V160 H0Z" fill="var(--p-w1)" />
          <path d="M0 100 C140 60 270 140 410 100 S680 60 800 105 V160 H0Z" fill="var(--p-w2)" />
        </svg>
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm opacity-75">{t("hero.totalBalance", { count: data.activeAccounts })}</p>
            <HeroBalance balances={data.balances} currencyCode={currencyCode} />
          </div>
          <div className="flex flex-wrap gap-5 sm:gap-8">
            {[
              { label: t("hero.income"), value: month.income },
              { label: t("hero.expense"), value: month.expense },
              { label: t("hero.net"), value: month.net },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-sm opacity-75">{label}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{formatMoney(value, locale, currencyCode)}</p>
              </div>
            ))}
          </div>
        </div>

        {bucketTotal > 0 && (
          <>
            <div className="relative mt-6 flex h-3 gap-0.5 overflow-hidden rounded-full" aria-label={t("hero.split")}>
              {bucketShare.map(({ bucket, percent }) =>
                percent > 0 ? <span key={bucket} className={BUCKET_COLOR_CLASS[bucket].bar} style={{ width: `${percent}%` }} /> : null
              )}
            </div>
            <div className="relative mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs">
              {bucketShare.map(({ bucket, percent }) => (
                <span key={bucket}>
                  <i className={`mr-1.5 inline-block size-2 rounded-full ${BUCKET_COLOR_CLASS[bucket].dot}`} />
                  {tc(`bucket.${bucket}`)} {percent}%
                </span>
              ))}
            </div>
          </>
        )}
      </section>

      <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-2 lg:grid-cols-4">
        <FinanceStatCard
          icon={Target}
          label={t("stats.plannedIncome")}
          value={month.plannedIncome === null ? t("stats.noBudget") : formatMoney(month.plannedIncome, locale, currencyCode)}
        />
        <FinanceStatCard
          icon={PiggyBank}
          label={t("stats.savings")}
          value={totalsText(data.savings.map((total) => ({ amount: total.saved, currencyCode: total.currencyCode })))}
          hint={savingsHint}
          tone="savings"
        />
        <FinanceStatCard
          icon={HandCoins}
          label={t("stats.iOwe")}
          value={totalsText(data.debts.map((total) => ({ amount: total.iOwe, currencyCode: total.currencyCode })))}
          tone="expense"
        />
        <FinanceStatCard
          icon={HandCoins}
          label={t("stats.owedToMe")}
          value={totalsText(data.debts.map((total) => ({ amount: total.owedToMe, currencyCode: total.currencyCode })))}
          tone="income"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-2xl border border-border bg-card px-4 py-3 text-card-foreground">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="font-semibold">{t("recent")}</h2>
            <Link href="/finance/transactions" className="text-sm text-primary hover:underline">
              {tc("actions.viewAll")}
            </Link>
          </div>
          {data.recentTransactions.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">{t("noTransactions")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {data.recentTransactions.map((tx) => (
                <TransactionRow key={tx.id} transaction={tx} />
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-4 text-card-foreground">
          <h2 className="mb-3 font-semibold">{t("shortcuts")}</h2>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_LINKS.map(({ href, key, icon: Icon }) => (
              <Link
                key={key}
                href={href}
                className="flex flex-col gap-2 rounded-xl border border-border p-3 text-sm font-medium transition-colors hover:bg-brand-soft"
              >
                <Icon className="size-5 text-primary" />
                {t(`links.${key}`)}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
