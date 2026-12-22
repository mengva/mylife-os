"use client"

import { Flame } from "lucide-react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { formatDateOnly } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { HEATMAP_LEVEL_CLASS, NS } from "../overview.constants"
import type { DashboardHabits } from "../overview.types"
import { formatWeekdayNarrow } from "../overview.utils"
import { DashboardPanel, DashboardPanelTitle } from "./dashboard-panel"

/** Habit streak and a 5-week heatmap ending on the period's end date (that day is ringed). */
export function HabitsPanel({ habits }: { habits: DashboardHabits }) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const lastIndex = habits.heatmap.length - 1

  return (
    <DashboardPanel>
      <DashboardPanelTitle href="/personal-growth/habits">{t("habits.title")}</DashboardPanelTitle>
      <div className="mb-4 flex items-center gap-2">
        <Flame className="size-7 text-wants" aria-hidden />
        <b className="text-3xl font-semibold">{habits.streak}</b>
        <span className="text-sm text-muted-foreground">
          {t("habits.streak", { count: habits.streak })} ·{" "}
          {habits.activeHabits > 0
            ? t("habits.doneOf", { done: habits.doneOnEndDate, total: habits.activeHabits })
            : t("habits.empty")}
        </span>
      </div>
      <div className="mb-1 grid grid-cols-7 gap-1.5 text-center text-xs text-muted-foreground" aria-hidden>
        {habits.heatmap.slice(0, 7).map((day) => (
          <span key={day.date}>{formatWeekdayNarrow(day.date, locale)}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {habits.heatmap.map((day, index) => (
          <span
            key={day.date}
            role="img"
            aria-label={t("habits.heatmapAria", { date: formatDateOnly(day.date, locale), level: day.level })}
            title={formatDateOnly(day.date, locale)}
            className={cn(
              "aspect-square rounded-md",
              HEATMAP_LEVEL_CLASS[day.level],
              index === lastIndex && "ring-2 ring-wants ring-offset-1 ring-offset-surface",
            )}
          />
        ))}
      </div>
    </DashboardPanel>
  )
}
