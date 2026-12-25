"use client"

import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { BUCKET_COLOR_CLASS } from "@/components/finance/category-color"
import { HeroBalance } from "@/components/finance/hero-balance"
import { formatMoney, formatMoneyCompact } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../overview.constants"
import type { DashboardSummary } from "../overview.types"
import { formatSignedPercent } from "../overview.utils"

/** Balance per currency, period totals and the needs / wants / savings split. */
export function BalanceHero({ summary }: { summary: DashboardSummary }) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const { user, balance, currencyCode, totals, netChange, buckets } = summary

  const name = user ? (locale === "en" ? user.englishFirstName || user.firstName : user.firstName) : ""
  const greeting = name ? t("hero.greeting", { name }) : t("hero.greetingNoName")
  const breakdown = [
    { key: "income", value: totals.income },
    { key: "expenses", value: totals.expense },
    { key: "saved", value: totals.net },
  ] as const
  const percentOf = (bucket: string) => buckets.find((b) => b.bucket === bucket)?.percent ?? 0
  const hasSpending = buckets.some((b) => b.amount > 0)

  return (
    <section className="relative mb-4 overflow-hidden rounded-[18px] bg-sidebar px-5 py-6 text-sidebar-foreground md:px-7 md:py-6">
      <svg
        className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 w-full opacity-80"
        viewBox="0 0 800 160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 70 C130 20 260 120 400 70 S670 20 800 70 V160 H0Z" fill="var(--p-w1)" />
        <path d="M0 100 C140 60 270 140 410 100 S680 60 800 105 V160 H0Z" fill="var(--p-w2)" />
      </svg>

      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-sm opacity-75">
            {greeting} · {t("hero.balanceAcross", { count: balance.accountCount })}
          </p>
          <HeroBalance balances={balance.totals} currencyCode={currencyCode} />
          {netChange === null ? (
            <span className="mt-2 inline-flex rounded-full bg-sidebar-accent px-2.5 py-0.5 text-xs opacity-80">
              {t("hero.noPrevious")}
            </span>
          ) : (
            <span
              className={cn(
                "mt-2 inline-flex rounded-full px-2.5 py-0.5 text-xs",
                netChange >= 0 ? "bg-income/15 text-income" : "bg-expense/15 text-expense",
              )}
            >
              {t("hero.netChange", { value: formatSignedPercent(netChange, locale) })}
            </span>
          )}
        </div>
        <div className="flex gap-5 sm:gap-8">
          {breakdown.map(({ key, value }) => (
            <div key={key}>
              <p className="text-xs opacity-75">{t(`hero.${key}`)}</p>
              <p className="mt-1 text-lg font-semibold" title={formatMoney(value, locale, currencyCode)}>
                {formatMoneyCompact(value, locale, currencyCode)}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div
        className="relative mt-6 flex h-4 gap-0.5 overflow-hidden rounded-full bg-sidebar-accent"
        role="img"
        aria-label={t("hero.bucketsAria", {
          needs: percentOf("NEEDS"),
          wants: percentOf("WANTS"),
          savings: percentOf("SAVINGS"),
        })}
      >
        {hasSpending &&
          buckets.map((b) =>
            b.percent > 0 ? (
              <span key={b.bucket} className={BUCKET_COLOR_CLASS[b.bucket].bar} style={{ width: `${b.percent}%` }} />
            ) : null,
          )}
      </div>
      <div className="relative mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs">
        {buckets.map((b) => {
          const label = t(`buckets.${b.bucket}`)
          return (
            <span key={b.bucket}>
              <i className={cn("mr-1.5 inline-block size-2 rounded-full", BUCKET_COLOR_CLASS[b.bucket].dot)} />
              {b.plannedPercent === null
                ? t("hero.bucketNoPlan", { label, percent: b.percent })
                : t("hero.bucketWithPlan", { label, percent: b.percent, plan: b.plannedPercent })}
            </span>
          )
        })}
      </div>
    </section>
  )
}
