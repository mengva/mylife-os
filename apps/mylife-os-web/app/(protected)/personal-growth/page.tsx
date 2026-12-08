"use client"

import { Target, Repeat, GraduationCap, User } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"

export default function PersonalGrowthPage() {
  const { t } = useT("app/layout/translation.sidebar")
  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.personalGrowth")}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link href="/personal-growth/goals" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <Target className="size-6 mb-2" />
          <span>{t("nav.goals")}</span>
        </Link>
        <Link href="/personal-growth/habits" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <Repeat className="size-6 mb-2" />
          <span>{t("nav.habits")}</span>
        </Link>
        <Link href="/personal-growth/learning" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <GraduationCap className="size-6 mb-2" />
          <span>{t("nav.learning")}</span>
        </Link>
      </div>
    </div>
  )
}