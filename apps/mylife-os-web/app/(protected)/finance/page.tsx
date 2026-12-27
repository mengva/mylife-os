"use client"

import { Wallet, ChartNoAxesCombined, ArrowLeftRight, PiggyBank, CreditCard, Tags, BookUser, CalendarSync } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"

export default function FinancePage() {
  const { t } = useT("layout/sidebar")
  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.finance")}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/finance/overview" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <Wallet className="size-6 mb-2" />
          <span>{t("nav.financeOverview")}</span>
        </Link>
        <Link href="/finance/transactions" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <ArrowLeftRight className="size-6 mb-2" />
          <span>{t("nav.transactions")}</span>
        </Link>
        <Link href="/finance/accounts" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <Wallet className="size-6 mb-2" />
          <span>{t("nav.accounts")}</span>
        </Link>
        <Link href="/finance/categories" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <Tags className="size-6 mb-2" />
          <span>{t("nav.categories")}</span>
        </Link>
        <Link href="/finance/budgets" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <ChartNoAxesCombined className="size-6 mb-2" />
          <span>{t("nav.budgets")}</span>
        </Link>
        <Link href="/finance/savings" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <PiggyBank className="size-6 mb-2" />
          <span>{t("nav.savings")}</span>
        </Link>
        <Link href="/finance/recurring" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <CalendarSync className="size-6 mb-2" />
          <span>{t("nav.recurring")}</span>
        </Link>
        <Link href="/finance/debts" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <CreditCard className="size-6 mb-2" />
          <span>{t("nav.debts")}</span>
        </Link>
        <Link href="/finance/contacts" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <BookUser className="size-6 mb-2" />
          <span>{t("nav.contacts")}</span>
        </Link>
      </div>
    </div>
  )
}