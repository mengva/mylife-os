"use client"

import { Check, Circle, Flame, Pause, Pencil, Play, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { HABIT_ICON_COMPONENT, NS } from "../habits.constants"
import type { Habit } from "../habits.types"
import { formatDateOnly } from "@/lib/dates/dates"

interface Props {
  habit: Habit
  weekDates: string[]
  /** A tick that is being saved: shown at once, before the server answers. */
  pending?: { habitId: string; date: string; done: boolean }
  onToggle: (date: string, done: boolean) => void
  onSetActive: (isActive: boolean) => void
  onEdit: () => void
  onDelete: () => void
}

export function HabitRow({ habit, weekDates, pending, onToggle, onSetActive, onEdit, onDelete }: Props) {
  const { t } = useT(NS)
  const Icon = HABIT_ICON_COMPONENT[habit.icon]
  const weekly = habit.frequency !== "DAILY"

  return (
    <div className={cn("rounded-xl px-2.5 py-2 transition-colors hover:bg-brand-soft/50", !habit.isActive && "opacity-60")}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Icon className="size-4.5" aria-hidden />
        </div>

        <div className="min-w-37.5 flex-1">
          <b className="block truncate font-semibold">{habit.name}</b>
          <small className="flex flex-wrap items-center gap-x-1.5 text-muted-foreground">
            <span>{t(`frequency.${habit.frequency}`)}</span>
            {weekly && (
              <span>· {t("thisWeek", { done: habit.thisWeekCount, target: habit.targetCount })}</span>
            )}
            <span className="inline-flex items-center gap-1">
              · <Flame className="size-3.5 text-wants" aria-hidden />
              {t(weekly ? "streakWeeks" : "streakDays", { count: habit.streak })}
            </span>
            {!habit.isActive && <span>· {t("paused")}</span>}
          </small>
        </div>

        <div className="flex gap-1.5" role="group" aria-label={t("weekLabel", { name: habit.name })}>
          {weekDates.map((date, i) => {
            const isPending = pending?.habitId === habit.id && pending.date === date
            const done = isPending ? pending.done : habit.week[i]
            const beforeStart = date < habit.startDate
            return (
              <button
                key={date}
                type="button"
                aria-pressed={done}
                aria-label={`${habit.name} · ${formatDateOnly(date)}`}
                title={formatDateOnly(date)}
                disabled={!habit.isActive || beforeStart}
                onClick={() => onToggle(date, !done)}
                className={cn(
                  "grid size-8.5 place-items-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                  done
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-brand-soft hover:text-foreground",
                  isPending && "opacity-70",
                )}
              >
                {done ? <Check className="size-3.5" aria-hidden /> : <Circle className="size-3.5" aria-hidden />}
              </button>
            )
          })}
        </div>

        <div className="flex gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => onSetActive(!habit.isActive)}
            aria-label={habit.isActive ? t("pause") : t("resume")}
            title={habit.isActive ? t("pause") : t("resume")}
          >
            {habit.isActive ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
          </Button>
          <Button variant="outline" size="icon-sm" onClick={onEdit} aria-label={t("edit")} title={t("edit")}>
            <Pencil className="size-3.5" />
          </Button>
          <Button variant="outline" size="icon-sm" onClick={onDelete} aria-label={t("delete")} title={t("delete")}>
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2 pl-13">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-primary" style={{ width: `${habit.rate}%` }} />
        </div>
        <small className="w-24 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
          {t("rate28", { value: habit.rate })}
        </small>
      </div>
    </div>
  )
}
