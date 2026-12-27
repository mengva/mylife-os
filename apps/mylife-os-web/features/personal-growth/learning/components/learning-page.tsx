"use client"

import { useEffect, useMemo, useState } from "react"
import { BookOpen, Clock, GraduationCap, Layers, Plus, Search, Timer } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Loading } from "@/components/common/loading"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { FinanceStatCard } from "@/components/finance/finance-stat-card"
import { MusicChip } from "@/components/music/music-chip"
import { formatMinutes } from "@/lib/i18n/format-minutes"
import { useLearning } from "../hooks/use-learning"
import { ALL_TOPICS, NO_TOPIC, NS, SEARCH_DEBOUNCE_MS } from "../learning.constants"
import type { LearningRecord } from "../learning.types"
import { LearningFormDialog } from "./learning-form-dialog"
import { LearningRow } from "./learning-row"
import { LearningTopics } from "./learning-topics"
import { LearningWeeklyChart } from "./learning-weekly-chart"

export default function LearningPage() {
  const { t } = useT(NS)
  const { t: tCommon } = useT("translation")
  const [topicFilter, setTopicFilter] = useState(ALL_TOPICS)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [form, setForm] = useState<{ record?: LearningRecord } | null>(null)

  // Debounce the search box so every key press does not hit the API.
  useEffect(() => {
    const id = setTimeout(() => setSearch(searchInput), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(id)
  }, [searchInput])

  const { today, records, isLoading, isError, refetch, overview, activeTopic, create, update, remove } = useLearning(topicFilter, search)

  const topicNames = useMemo(
    () => (overview?.byTopic ?? []).map((row) => row.topic).filter((topic): topic is string => topic !== null),
    [overview],
  )
  const allSessions = overview?.stats.sessions ?? 0

  const confirmDelete = async (id: string) => {
    if (!window.confirm(t("confirmDelete"))) return
    try {
      await remove(id)
    } catch {
      // The error toast is already shown.
    }
  }

  return (
    <div className="space-y-5">
      <FinancePageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button onClick={() => setForm({})}>
            <Plus className="size-4" />
            {t("newRecord")}
          </Button>
        }
      />

      {isLoading ? (
        <Loading />
      ) : isError || !overview ? (
        <FinanceEmptyState
          icon={GraduationCap}
          title={t("error.load")}
          action={<Button variant="outline" onClick={refetch}>{t("retry")}</Button>}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
            <FinanceStatCard icon={Clock} label={t("stats.hours")} value={formatMinutes(overview.stats.totalMinutes, tCommon)} />
            <FinanceStatCard icon={BookOpen} tone="needs" label={t("stats.sessions")} value={String(overview.stats.sessions)} />
            <FinanceStatCard icon={Layers} tone="wants" label={t("stats.topics")} value={String(overview.stats.topics)} />
            <FinanceStatCard
              icon={Timer}
              tone="savings"
              label={t("stats.average")}
              value={t("minutes", { count: overview.stats.averageMinutes })}
            />
          </div>

          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4">
              <label className="relative block">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  aria-label={t("searchPlaceholder")}
                  className="pl-9"
                />
              </label>

              <div className="flex flex-wrap gap-2">
                <MusicChip active={activeTopic === ALL_TOPICS} onClick={() => setTopicFilter(ALL_TOPICS)}>
                  {t("all")} <small>{allSessions}</small>
                </MusicChip>
                {overview.byTopic.map((row) => {
                  const value = row.topic ?? NO_TOPIC
                  return (
                    <MusicChip key={value} active={activeTopic === value} onClick={() => setTopicFilter(value)}>
                      {row.topic ?? t("general")} <small>{row.sessions}</small>
                    </MusicChip>
                  )
                })}
              </div>

              <section className="rounded-2xl bg-card p-3 text-card-foreground">
                {records.length === 0 ? (
                  <p className="py-10 text-center text-muted-foreground">{t("empty")}</p>
                ) : (
                  <div className="space-y-1">
                    {records.map((record) => (
                      <LearningRow
                        key={record.id}
                        record={record}
                        onEdit={() => setForm({ record })}
                        onDelete={() => void confirmDelete(record.id)}
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>

            <div className="space-y-4">
              <LearningWeeklyChart weeks={overview.weekly} />
              <LearningTopics topics={overview.byTopic} />
            </div>
          </div>
        </>
      )}

      {/* Remounted on every open so the form starts empty, or with the record to change */}
      <LearningFormDialog
        key={form ? (form.record?.id ?? "new") : "closed"}
        open={form !== null}
        today={today}
        topics={topicNames}
        record={form?.record}
        onOpenChange={(open) => !open && setForm(null)}
        onCreate={create}
        onUpdate={update}
      />
    </div>
  )
}
