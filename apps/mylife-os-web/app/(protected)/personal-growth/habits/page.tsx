"use client"

import { Flame, Repeat, Calendar } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"

export default function HabitsPage() {
  const { t } = useT("app/layout/translation.sidebar")
  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.habits")}</h1>
      <p className="text-muted-foreground mb-4">{t("personalGrowth.habitsSubtitle")}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface p-4">
          <Flame className="size-4 mb-2 text-wants" />
          <h3>{t("general.habitStreak")}</h3>
          <p className="text-muted-foreground">Track your habit streaks</p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <Repeat className="size-4 mb-2" />
          <h3>{t("general.habitTracker")}</h3>
          <p className="text-muted-foreground">Habit tracking</p>
        </div>
      </div>
    </div>
  )
}