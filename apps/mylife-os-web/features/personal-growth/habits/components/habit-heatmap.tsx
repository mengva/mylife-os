"use client"

import { CalendarDays } from "lucide-react"
import { useT } from "next-i18next/client"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../habits.constants"
import type { HabitHeatmapDay } from "../habits.types"
import { formatDateOnly } from "@/lib/dates/dates"
import { heatColor, weekdayShort } from "../habits.utils"

const LEGEND_STEPS = [0, 0.25, 0.5, 0.75, 1]

export function HabitHeatmap({ days }: { days: HabitHeatmapDay[] }) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const firstWeek = days.slice(0, 7)

  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <h2 className="mb-1 flex items-center gap-2 font-semibold">
        <CalendarDays className="size-4.5 text-muted-foreground" aria-hidden />
        {t("heatmap.title")}
      </h2>
      <p className="mb-3 text-[13px] text-muted-foreground">{t("heatmap.subtitle")}</p>

      <div className="flex gap-1.5">
        {/* Weekday labels (from the user's first day of the week) */}
        <div className="grid grid-rows-7 gap-1 text-[10px] leading-none text-muted-foreground" aria-hidden>
          {firstWeek.map((day, i) => (
            <span key={day.date} className="flex items-center">
              {i % 2 === 0 ? weekdayShort(day.date, locale) : ""}
            </span>
          ))}
        </div>
        <div className="grid flex-1 grid-flow-col grid-rows-7 gap-1" role="list" aria-label={t("heatmap.title")}>
          {days.map((day) => {
            const label =
              day.ratio === null
                ? ""
                : `${formatDateOnly(day.date)}: ${t("heatmap.cell", { done: day.done, total: day.total })}`
            return (
              <span
                key={day.date}
                role="listitem"
                aria-label={label || undefined}
                aria-hidden={day.ratio === null || undefined}
                title={label}
                className="aspect-square rounded-[5px]"
                style={{ background: heatColor(day.ratio) }}
              />
            )
          })}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-[13px] text-muted-foreground">
        <span>{t("heatmap.less")}</span>
        <span className="flex gap-1" aria-hidden>
          {LEGEND_STEPS.map((step) => (
            <span key={step} className="size-3.5 rounded" style={{ background: heatColor(step) }} />
          ))}
        </span>
        <span>{t("heatmap.more")}</span>
      </div>
    </section>
  )
}
