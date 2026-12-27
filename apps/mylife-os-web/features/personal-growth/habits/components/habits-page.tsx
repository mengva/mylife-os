"use client"

import { useState } from "react"
import { CheckCircle2, Flame, Gauge, Plus, Repeat } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Loading } from "@/components/common/loading"
import { EmptyState } from "@/components/common/empty-state"
import { PageHeader } from "@/components/common/page-header"
import { StatCard } from "@/components/common/stat-card"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useHabits } from "../hooks/use-habits"
import { NS } from "../habits.constants"
import type { Habit } from "../habits.types"
import { weekdayShort } from "../habits.utils"
import { HabitFormDialog } from "./habit-form-dialog"
import { HabitHeatmap } from "./habit-heatmap"
import { HabitRow } from "./habit-row"

export default function HabitsPage() {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const { today, overview, isLoading, isError, refetch, pendingToggle, create, update, setActive, remove, toggle } = useHabits()
  const [form, setForm] = useState<{ habit?: Habit } | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const changeActive = async (id: string, isActive: boolean) => {
    try {
      await setActive(id, isActive)
    } catch {
      // The error toast is already shown.
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button onClick={() => setForm({})}>
            <Plus className="size-4" />
            {t("newHabit")}
          </Button>
        }
      />

      {isLoading ? (
        <Loading />
      ) : isError || !overview ? (
        <EmptyState
          icon={Repeat}
          title={t("error.load")}
          action={<Button variant="outline" onClick={() => void refetch()}>{t("retry")}</Button>}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Repeat} label={t("stats.active")} value={String(overview.stats.activeHabits)} />
            <StatCard
              icon={CheckCircle2}
              tone="needs"
              label={t("stats.today")}
              value={`${overview.stats.doneToday} / ${overview.stats.activeHabits}`}
            />
            <StatCard icon={Flame} tone="wants" label={t("stats.bestStreak")} value={String(overview.stats.bestStreak)} />
            <StatCard icon={Gauge} tone="savings" label={t("stats.rate")} value={`${overview.stats.averageRate}%`} />
          </div>

          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
            <section className="min-w-0 rounded-2xl bg-card p-4 text-card-foreground">
              {overview.habits.length === 0 ? (
                <p className="py-10 text-center text-muted-foreground">{t("empty")}</p>
              ) : (
                <>
                  {/* Day headings above the tick boxes */}
                  <div className="mb-1 hidden justify-end gap-1.5 pr-[114px] text-xs font-semibold text-muted-foreground sm:flex" aria-hidden>
                    {overview.weekDates.map((date) => (
                      <span key={date} className={date === today ? "w-8.5 text-center text-primary" : "w-8.5 text-center"}>
                        {weekdayShort(date, locale)}
                      </span>
                    ))}
                  </div>
                  <div className="space-y-1">
                    {overview.habits.map((habit) => (
                      <HabitRow
                        key={habit.id}
                        habit={habit}
                        weekDates={overview.weekDates}
                        pending={pendingToggle}
                        onToggle={(date, done) => toggle(habit.id, date, done)}
                        onSetActive={(isActive) => void changeActive(habit.id, isActive)}
                        onEdit={() => setForm({ habit })}
                        onDelete={() => setDeletingId(habit.id)}
                      />
                    ))}
                  </div>
                </>
              )}
            </section>
            <HabitHeatmap days={overview.heatmap} />
          </div>
        </>
      )}

      {/* Remounted on every open so the form starts empty, or with the habit to change */}
      <HabitFormDialog
        key={form ? (form.habit?.id ?? "new") : "closed"}
        open={form !== null}
        today={today}
        habit={form?.habit}
        onOpenChange={(open) => !open && setForm(null)}
        onCreate={create}
        onUpdate={update}
      />

      {/* When deleting fails the error toast is already shown, and the question stays open. */}
      <ConfirmDialog
        open={deletingId !== null}
        onOpenChange={(open) => !open && setDeletingId(null)}
        title={t("confirmDelete")}
        description={t("confirmTrash")}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        variant="destructive"
        onConfirm={async () => {
          if (deletingId) await remove(deletingId)
        }}
      />
    </div>
  )
}
