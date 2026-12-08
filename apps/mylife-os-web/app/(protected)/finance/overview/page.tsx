"use client"

import { Wallet, ChartNoAxesCombined, Flame, Wifi, Utensils, ArrowUpRight } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"

export default function FinanceOverviewPage() {
  const { t } = useT("app/layout/translation.sidebar")
  const money = (amount: string) => `₭ ${amount}`

  // Sample data
  const categories = [
    { label: "Food & dining", amount: "1,820,000", percent: 70, color: "bg-expense" },
    { label: "Transport", amount: "940,000", percent: 48, color: "bg-needs" },
    { label: "Bills & utilities", amount: "780,000", percent: 39, color: "bg-health" },
    { label: "Personal", amount: "620,000", percent: 32, color: "bg-wants" },
  ]

  const transactions = [
    { title: "Lunch at Khop Chai Deu", detail: "Food · Cash", amount: "-185,000", icon: Utensils, positive: false },
    { title: "Freelance project", detail: "Income · BCEL One", amount: "+4,500,000", icon: Flame, positive: true },
  ]

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.financeOverview")}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-[20px] bg-side px-5 py-6 text-white">
          <p className="text-sm text-white opacity-75">Total balance across 5 accounts</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight md:text-5xl">₭ 18,450,000</p>
          <span className="mt-2 inline-flex rounded-full bg-income/15 px-2.5 py-0.5 text-xs text-income">+8.2% vs October</span>
        </div>
        <div className="rounded-[20px] bg-side px-5 py-6 text-white">
          <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 w-full opacity-80" viewBox="0 0 800 160" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 70 C130 20 260 120 400 70 S670 20 800 70 V160 H0Z" fill="var(--p-w1)" />
            <path d="M0 100 C140 60 270 140 410 100 S680 60 800 105 V160 H0Z" fill="var(--p-w2)" />
          </svg>
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-sm text-white opacity-75">Sabaidee Mengva</p>
              <p className="mt-1 text-4xl font-semibold tracking-tight md:text-5xl">{money("18,450,000")}</p>
              <span className="mt-2 inline-flex rounded-full bg-income/15 px-2.5 py-0.5 text-xs text-income">+8.2% vs October</span>
            </div>
            <div className="flex gap-5 sm:gap-8">
              {[["Income", "9.8M"], ["Expenses", "6.1M"], ["Saved", "2.9M"]].map(([label, value]) => (
                <div key={label}>
                  <p className="text-sm text-white opacity-75">{label}</p>
                  <p className="mt-1 text-lg font-semibold text-white">{money(value)}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="relative mt-6 flex h-4 gap-0.5 overflow-hidden rounded-full" aria-label="Needs 42%, wants 28%, savings 30%">
            <span className="w-[42%] bg-needs" /><span className="w-[28%] bg-wants" /><span className="w-[30%] bg-savings" />
          </div>
          <div className="relative mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-sidebar-foreground">
            <span><i className="mr-1.5 inline-block size-2 rounded-full bg-needs" />Needs 42% (plan 40%)</span>
            <span><i className="mr-1.5 inline-block size-2 rounded-full bg-wants" />Wants 28% (plan 30%)</span>
            <span><i className="mr-1.5 inline-block size-2 rounded-full bg-savings" />Savings 30% (plan 30%)</span>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">{t("general.recentTransactions")}</h2>
        <div className="divide-y divide-border">
          {transactions.map(({ title, detail, amount, icon: Icon, positive }) => (
            <div key={title} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">{<Icon />}</span>
              <div className="min-w-0 flex-1 text-sm font-medium">{title}<small className="mt-0.5 block text-xs font-normal text-muted-foreground">{detail}</small></div>
              <b className={positive ? 'text-income' : 'text-ink'}>{amount}</b>{positive && <ArrowUpRight className="size-4 text-income" />}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
