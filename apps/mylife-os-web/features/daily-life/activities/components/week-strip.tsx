"use client"

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { NS } from "../activities.constants"
import { addDays, dateLocale } from "../activities.utils"
import { toISODate } from "../activities.utils"
import { cn } from "@workspace/ui/lib/utils"
import { createDateFormat } from "@/lib/i18n/intl-format"

interface Props {
  weekStart: Date
  selected: string
  today: string
  counts: Record<string, number>
  onSelect: (date: string) => void
  onPrev: () => void
  onNext: () => void
  onToday: () => void
}

export function WeekStrip({ weekStart, selected, today, counts, onSelect, onPrev, onNext, onToday }: Props) {
  const { t, i18n } = useT(NS)
  const locale = dateLocale(i18n.language)
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const weekday = createDateFormat(locale, { weekday: "short" })
  const dm = createDateFormat(locale, { day: "numeric", month: "short" })

  return (
    <section className="rounded-2xl bg-card p-4 md:p-5">
      <div className="mb-4 flex items-center gap-2">
        <h2 className="mr-auto text-base font-semibold">
          {dm.format(days[0])} – {dm.format(days[6])} {days[6] ? days[6].getFullYear() : ""}
        </h2>
        <Button variant="outline" size="icon" onClick={onPrev} aria-label={t("week.prev")}>
          <ChevronLeft className="size-4" />
        </Button>
        <Button variant="outline" onClick={onToday}>
          <CalendarDays className="size-4" />
          {t("today")}
        </Button>
        <Button variant="outline" size="icon" onClick={onNext} aria-label={t("week.next")}>
          <ChevronRight className="size-4" />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {days.map((d) => {
          const key = toISODate(d)
          const isSel = key === selected
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              aria-pressed={isSel}
              className={cn(
                "rounded-xl border px-1 py-2.5 text-center leading-tight transition-colors",
                isSel
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-muted/40 hover:bg-muted"
              )}
            >
              <small className={cn("block text-xs", !isSel && "text-muted-foreground")}>
                {weekday.format(d)}
              </small>
              <b className={cn("my-0.5 block text-lg", key === today && !isSel && "text-primary")}>
                {d.getDate()}
              </b>
              <span className={cn("text-xs", !isSel && "text-muted-foreground")}>{counts[key] || "·"}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
