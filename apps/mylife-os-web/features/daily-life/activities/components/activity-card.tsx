"use client"

import { Check, Clock, MapPin, Pencil } from "lucide-react"
import { useT } from "next-i18next/client"
import { NS } from "../activities.constants"
import { clockTime } from "@/lib/dates/dates"
import type { Activity } from "../activities.types"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

interface Props {
  activity: Activity
  color: string
  categoryName?: string
  onEdit: () => void
  onToggle: () => void
}

export function ActivityCard({ activity: a, color, categoryName, onEdit, onToggle }: Props) {
  const { t } = useT(NS)
  const time = a.isAllDay ? t("allDay") : clockTime(a.startAt)
  const range = !a.isAllDay && a.endAt ? `${clockTime(a.startAt)} – ${clockTime(a.endAt)}` : null

  return (
    <article className="grid grid-cols-[64px_1fr_auto] items-center gap-3 rounded-2xl border-l-[5px] bg-card p-3.5 md:grid-cols-[76px_1fr_auto] md:gap-4 md:p-4" style={{ borderLeftColor: color }}>
      <div className="font-semibold leading-tight">{time}</div>

      <div className="min-w-0">
        <h3 className="flex flex-wrap items-center gap-2 font-semibold">
          <span className={cn(a.isCompleted && "text-muted-foreground line-through")}>{a.title}</span>
          {categoryName && (
            <span className="rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ color, background: `color-mix(in srgb, ${color} 15%, transparent)` }}>
              {categoryName}
            </span>
          )}
        </h3>
        {(range || a.location) && (
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {range && (
              <span className="flex items-center gap-1.5">
                <Clock className="size-3.5" />
                {range}
              </span>
            )}
            {a.location && (
              <span className="flex items-center gap-1.5">
                <MapPin className="size-3.5" />
                {a.location}
              </span>
            )}
          </div>
        )}
        {a.description && <p className="mt-1 text-sm text-muted-foreground">{a.description}</p>}
      </div>

      <div className="flex items-center gap-1.5">
        <Button variant="ghost" size="icon" onClick={onEdit} aria-label={t("edit")}>
          <Pencil className="size-4" />
        </Button>
        <button
          type="button"
          onClick={onToggle}
          aria-label={t("toggleDone")}
          aria-pressed={a.isCompleted}
          className={cn("grid size-8 place-items-center rounded-full border-2 transition-colors", a.isCompleted ? "border-primary bg-primary text-primary-foreground" : "text-transparent hover:text-muted-foreground")}
        >
          <Check className="size-4" />
        </button>
      </div>
    </article>
  )
}
