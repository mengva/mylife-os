"use client"

import { useMemo, useState } from "react"
import { Plus } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { GoalCard } from "./goal-card"
import { GoalDetailDialog } from "./goal-detail-dialog"
import { GoalFilters } from "./goal-filters"
import { GoalFormDialog } from "./goal-form-dialog"
import { GoalStats } from "./goal-stats"
import { useGoalDetail, useGoals } from "../hooks/use-goals"
import { NS, STATUSES } from "../goals.constants"
import type { Goal, GoalFilter, GoalInput } from "../goals.types"
import { LoadError } from "@/components/common/load-error"
import { Loading } from "@/components/common/loading"

export default function GoalsPage() {
  const { t } = useT(NS)
  const { goals, loading, error, refetch, create, update, updateProgress, remove } = useGoals()

  const [filter, setFilter] = useState<GoalFilter>("ALL")
  const [search, setSearch] = useState("")
  const [detailId, setDetailId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Goal | null>(null)

  // Show the list version at once; the progress history fills in when it arrives.
  const detailFull = useGoalDetail(detailId)
  const detail: Goal | null = detailId
    ? (detailFull?.id === detailId ? detailFull : goals.find((g) => g.id === detailId)) ?? null
    : null

  const counts = useMemo(() => {
    const c = { ALL: goals.length } as Record<GoalFilter, number>
    STATUSES.forEach((s) => (c[s] = goals.filter((g) => g.status === s).length))
    return c
  }, [goals])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return goals.filter(
      (g) =>
        (filter === "ALL" || g.status === filter) &&
        (!q || `${g.title} ${g.description ?? ""}`.toLowerCase().includes(q))
    )
  }, [goals, filter, search])

  const openNew = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const handleSave = async (input: GoalInput) => {
    if (editing) await update(editing.id, input)
    else await create(input)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="size-4" />
          {t("newGoal")}
        </Button>
      </div>

      <GoalStats goals={goals} />

      <GoalFilters filter={filter} onFilter={setFilter} counts={counts} search={search} onSearch={setSearch} />

      {error && <LoadError message={t("error.load")} onRetry={() => void refetch()} />}

      <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))]">
        {loading ? (
          <Loading />
        ) : error && goals.length === 0 ? null : visible.length === 0 ? (
          <p className="col-span-full rounded-2xl bg-card p-10 text-center text-muted-foreground">{t("empty")}</p>
        ) : (
          visible.map((g) => <GoalCard key={g.id} goal={g} onOpen={() => setDetailId(g.id)} />)
        )}
      </div>

      <GoalDetailDialog
        goal={detail}
        onClose={() => setDetailId(null)}
        onUpdateProgress={async (progress, note) => {
          if (!detail) return
          await updateProgress(detail.id, progress, note)
        }}
        onEdit={() => {
          setEditing(detail)
          setDetailId(null)
          setFormOpen(true)
        }}
        onDelete={async () => {
          if (!detail) return
          await remove(detail.id)
          setDetailId(null)
        }}
      />

      <GoalFormDialog open={formOpen} onOpenChange={setFormOpen} goal={editing} onSave={handleSave} />
    </div>
  )
}
