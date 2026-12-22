"use client"

import { BarChart3 } from "lucide-react"
import { useT } from "next-i18next/client"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../learning.constants"
import type { LearningWeek } from "../learning.types"
import { formatShortDate } from "../learning.utils"

/** Height of the tallest bar, in px. */
const MAX_BAR = 110

export function LearningWeeklyChart({ weeks }: { weeks: LearningWeek[] }) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const max = Math.max(1, ...weeks.map((w) => w.minutes))
  const hasData = weeks.some((w) => w.minutes > 0)

  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <h2 className="mb-3 flex items-center gap-2 font-semibold">
        <BarChart3 className="size-4.5 text-muted-foreground" aria-hidden />
        {t("weekly.title")}
      </h2>

      {!hasData ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{t("weekly.empty")}</p>
      ) : (
        <>
          <div className="flex h-36 items-end gap-2 border-b border-muted-foreground/40" aria-hidden>
            {weeks.map((week) => {
              const range = `${formatShortDate(week.start, locale)} – ${formatShortDate(week.end, locale)}`
              return (
                <div key={week.end} className="group relative flex flex-1 flex-col items-center justify-end">
                  <div
                    className="w-full max-w-7 rounded-t-[4px] bg-primary transition-opacity group-hover:opacity-80"
                    style={{ height: week.minutes > 0 ? Math.max(3, Math.round((week.minutes / max) * MAX_BAR)) : 0 }}
                  />
                  {/* Hover tooltip */}
                  <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden w-max rounded-lg border border-border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md group-hover:block">
                    <p className="font-semibold">{range}</p>
                    <p className="tabular-nums">{t("minutes", { count: week.minutes })}</p>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="mt-1 flex gap-2 text-[11px] text-muted-foreground" aria-hidden>
            {weeks.map((week, i) => (
              <span key={week.end} className="flex-1 truncate text-center">
                {i % 2 === 1 || i === weeks.length - 1 ? formatShortDate(week.end, locale) : ""}
              </span>
            ))}
          </div>

          {/* Same numbers as a table for screen readers */}
          <table className="sr-only">
            <caption>{t("weekly.title")}</caption>
            <thead>
              <tr>
                <th scope="col">{t("weekly.week")}</th>
                <th scope="col">{t("weekly.minutes")}</th>
              </tr>
            </thead>
            <tbody>
              {weeks.map((week) => (
                <tr key={week.end}>
                  <td>{`${formatShortDate(week.start, locale)} – ${formatShortDate(week.end, locale)}`}</td>
                  <td>{week.minutes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  )
}
