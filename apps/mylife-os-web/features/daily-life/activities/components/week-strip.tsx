"use client"

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { NS } from "../activities.constants"
import { cn } from "@workspace/ui/lib/utils"
import { addDays, formatDateOnly, formatDayParts } from "@/lib/dates/dates"
import { useAppLocale } from "@/lib/i18n/use-app-locale"

interface Props {
  weekStart: string
  selected: string
  today: string
  counts: Record<string, number>
  onSelect: (date: string) => void
  onPrev: () => void
  onNext: () => void
  onToday: () => void
}

export function WeekStrip({ weekStart, selected, today, counts, onSelect, onPrev, onNext, onToday }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  return (
    <section className="rounded-2xl bg-card p-4 md:p-5">
      <div className="mb-4 flex items-center gap-2">
        <h2 className="mr-auto text-base font-semibold">
          {formatDateOnly(days[0])} – {formatDateOnly(days[6])}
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
        {days.map((key) => {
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
                {formatDayParts(key, locale, { weekday: "short" })}
              </small>
              <b className={cn("my-0.5 block text-lg", key === today && !isSel && "text-primary")}>
                {Number(key.slice(8))}
              </b>
              <span className={cn("text-xs", !isSel && "text-muted-foreground")}>{counts[key] || "·"}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
