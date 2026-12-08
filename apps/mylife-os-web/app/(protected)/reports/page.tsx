"use client"

import { ChartNoAxesCombined, Tags, Target, CalendarDays } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"

export default function ReportsPage() {
  const { t } = useT("app/layout/translation.sidebar")

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.reports")}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link href="/finance/overview" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <ChartNoAxesCombined className="size-6 mb-2" />
          <span>{t("general.financialOverview")}</span>
        </Link>
        <Link href="/finance/categories" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <Tags className="size-6 mb-2" />
          <span>{t("nav.categories")}</span>
        </Link>
        <Link href="/personal-growth/goals" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <Target className="size-6 mb-2" />
          <span>{t("nav.goals")}</span>
        </Link>
        <Link href="/daily-life/activities" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <CalendarDays className="size-6 mb-2" />
          <span>{t("nav.dailyActivities")}</span>
        </Link>
      </div>
    </div>
  )
}