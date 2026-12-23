"use client"

import { useMemo, useState } from "react"
import { Plus } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ActivityCard } from "./activity-card"
import { ActivityDialog } from "./activity-dialog"
import { ActivityFilters } from "./activity-filters"
import { ActivitySummary } from "./activity-summary"
import { WeekStrip } from "./week-strip"
import { useActivities } from "../hooks/use-activities"
import { NS, WEEK_STARTS_ON } from "../activities.constants"
import { addDays, categoryColor, dateOf, parseISODate, startOfWeek, toISODate } from "../activities.utils"
import type { Activity, StatusFilter } from "../activities.types"
import { Loading } from "@/components/common/loading"

export default function DailyActivitiesPage() {
  const { t: tNav } = useT("layout/sidebar")
  const { t } = useT(NS)

  const today = toISODate(new Date())
  const [selected, setSelected] = useState(today)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<StatusFilter>("all")
  const [categoryId, setCategoryId] = useState("all")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Activity | null>(null)

  const weekStart = useMemo(() => {
    const parsed = parseISODate(selected)
    return startOfWeek(parsed ? parsed : new Date(), WEEK_STARTS_ON)
  }, [selected])
  const { activities, categories, loading, error, save, remove, toggle, createCategory } = useActivities(weekStart)

  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])

  const counts = useMemo(() => {
    const m: Record<string, number> = {}
    activities.forEach((a) => {
      const k = dateOf(a.startAt)
      m[k] = (m[k] ?? 0) + 1
    })
    return m
  }, [activities])

  const dayItems = useMemo(
    () =>
      activities
        .filter((a) => dateOf(a.startAt) === selected)
        .sort((a, b) => Number(b.isAllDay) - Number(a.isAllDay) || a.startAt.localeCompare(b.startAt)),
    [activities, selected]
  )

  const visible = dayItems.filter((a) => {
    const q = search.trim().toLowerCase()
    return (
      (categoryId === "all" || a.categoryId === categoryId) &&
      (status === "all" || (status === "done") === a.isCompleted) &&
      (!q || `${a.title} ${a.location ?? ""} ${a.description ?? ""}`.toLowerCase().includes(q))
    )
  })

  const openNew = () => {
    setEditing(null)
    setDialogOpen(true)
  }
  const openEdit = (a: Activity) => {
    setEditing(a)
    setDialogOpen(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{tNav("nav.dailyActivities")}</h1>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="size-4" />
          {t("newActivity")}
        </Button>
      </div>

      <WeekStrip
        weekStart={weekStart}
        selected={selected}
        today={today}
        counts={counts}
        onSelect={setSelected}
        onPrev={() => {
          if (selected) {
            const date = parseISODate(selected);
            if (date) {
              setSelected(toISODate(addDays(date, -7)))
            }
          }
        }}
        onNext={() => {
          if (selected) {
            const date = parseISODate(selected);
            if (date) {
              setSelected(toISODate(addDays(date, 7)))
            }
          }
        }}
        onToday={() => setSelected(today)}
      />

      <ActivityFilters
        search={search}
        onSearch={setSearch}
        status={status}
        onStatus={setStatus}
        categories={categories}
        categoryId={categoryId}
        onCategory={setCategoryId}
      />

      {error && <p className="text-sm text-destructive">{t("error.load")}</p>}

      <div className="grid gap-5 lg:grid-cols-[1fr_300px] lg:items-start">
        <div className="space-y-2.5">
          {loading ? (
            <Loading />
          ) : visible.length === 0 ? (
            <div className="rounded-2xl bg-card p-12 text-center text-muted-foreground">
              <b className="mb-1 block text-lg text-foreground">{t("empty.title")}</b>
              {t("empty.description")}
            </div>
          ) : (
            visible.map((a) => {
              const cat = a.categoryId ? catById.get(a.categoryId) : undefined
              return (
                <ActivityCard
                  key={a.id}
                  activity={a}
                  color={categoryColor(cat?.color)}
                  categoryName={cat?.name}
                  onEdit={() => openEdit(a)}
                  onToggle={() => toggle(a)}
                />
              )
            })
          )}
        </div>

        <div className="order-first lg:order-0">
          <ActivitySummary items={dayItems} categories={categories} />
        </div>
      </div>

      <ActivityDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        activity={editing}
        defaultDate={selected}
        categories={categories}
        onSave={(input) => save(editing?.id ?? null, input)}
        onDelete={() => remove(editing!.id)}
        onCreateCategory={createCategory}
      />
    </div>
  )
}
