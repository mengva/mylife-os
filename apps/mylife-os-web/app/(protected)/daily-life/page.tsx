"use client"

import { CalendarDays } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"

export default function DailyLifePage() {
  const { t } = useT("app/layout/translation.sidebar")
  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.dailyLife")}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link href="/daily-life/activities" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          <CalendarDays className="size-6 mb-2" />
          <span>{t("nav.dailyActivities")}</span>
        </Link>
        <Link href="/daily-life/journal" className="group rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
          {/* <JournalText className="size-6 mb-2" /> */}
          <span>{t("nav.dailyJournal")}</span>
        </Link>
      </div>
    </div>
  )
}