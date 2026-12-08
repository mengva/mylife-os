"use client"

import { useEffect, useMemo, useState } from "react"
import { Plus } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { GoalCard } from "./components/goal-card"
import { GoalDetailDialog } from "./components/goal-detail-dialog"
import { GoalFilters } from "./components/goal-filters"
import { GoalFormDialog } from "./components/goal-form-dialog"
import { GoalStats } from "./components/goal-stats"
import { useGoals } from "./hook/use-goals"
import { NS, STATUSES } from "./lib/constants"
import { goalsApi } from "./lib/goals-api"
import type { Goal, GoalFilter, GoalInput } from "./interface"
import { Loading } from "@/components/loading"

export default function GoalsPage() {
  const { t } = useT(NS)
  const { goals, loading, error, create, update, updateProgress, remove } = useGoals()

  const [filter, setFilter] = useState<GoalFilter>("ALL")
  const [search, setSearch] = useState("")
  const [detail, setDetail] = useState<Goal | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Goal | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 2000)
    return () => clearTimeout(id)
  }, [toast])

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

  const openDetail = async (g: Goal) => {
    setDetail(g) // show immediately, then load progress history
    try {
      setDetail(await goalsApi.get(g.id))
    } catch {
      /* keep the list version */
    }
  }

  const openNew = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const handleSave = async (input: GoalInput) => {
    if (editing) await update(editing.id, input)
    else await create(input)
    setToast(t("toast.saved"))
  }

  return (
    <div className="space-y-5 p-4 md:p-6">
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

      {error && <p className="text-sm text-destructive">{t("error.load")}</p>}

      <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))]">
        {loading ? (
          <Loading />
        ) : visible.length === 0 ? (
          <p className="col-span-full rounded-2xl bg-card p-10 text-center text-muted-foreground">{t("empty")}</p>
        ) : (
          visible.map((g) => <GoalCard key={g.id} goal={g} onOpen={() => openDetail(g)} />)
        )}
      </div>

      <GoalDetailDialog
        goal={detail}
        onClose={() => setDetail(null)}
        onUpdateProgress={async (progress, note) => {
          await updateProgress(detail!.id, progress, note)
          setDetail(null)
          setToast(t("toast.saved"))
        }}
        onEdit={() => {
          setEditing(detail)
          setDetail(null)
          setFormOpen(true)
        }}
        onDelete={async () => {
          await remove(detail!.id)
          setDetail(null)
          setToast(t("toast.deleted"))
        }}
      />

      <GoalFormDialog open={formOpen} onOpenChange={setFormOpen} goal={editing} onSave={handleSave} />

      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-60 -translate-x-1/2 rounded-xl bg-foreground px-4 py-2.5 text-background">
          {toast}
        </div>
      )}
    </div>
  )
}
