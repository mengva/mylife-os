"use client"

import { type ReactNode, useState } from "react"
import { Activity, ChevronLeft, ChevronRight } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { LoadError } from "@/components/common/load-error"
import { Loading } from "@/components/common/loading"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useActivityHistory } from "../hooks/use-activity-history"
import { NS } from "../activity-history.constants"
import type { ActivityHistoryFilters, AuditEvent } from "../activity-history.types"
import { EMPTY_FILTERS, hasFilters } from "../activity-history.utils"
import ActivityHistoryDetails from "./activity-history-details"
import { ActivityHistoryFiltersBar } from "./activity-history-filters"
import { ActivityHistoryTable } from "./activity-history-table"

export default function ActivityHistoryPage() {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [filters, setFilters] = useState<ActivityHistoryFilters>(EMPTY_FILTERS)
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<AuditEvent | null>(null)
  const { events, meta, loading, fetching, error, refetch, rangeInvalid, entities } = useActivityHistory(filters, page)

  const changeFilters = (next: ActivityHistoryFilters) => {
    setPage(1)
    setFilters(next)
  }

  let content: ReactNode
  if (loading) {
    content = <Loading />
  } else if (error) {
    content = <LoadError message={t("error.load")} onRetry={() => void refetch()} className="border-0 p-8" />
  } else if (events.length === 0) {
    content = (
      <p className="p-8 text-center text-muted-foreground">{hasFilters(filters) ? t("empty") : t("emptyAll")}</p>
    )
  } else {
    content = <ActivityHistoryTable events={events} locale={locale} onSelect={setSelected} />
  }

  return (
    <div className="space-y-5">
      <header>
        <div className="flex items-center gap-2">
          <Activity className="size-6 text-primary" aria-hidden="true" />
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
        </div>
        <p className="mt-1 text-muted-foreground">{t("subtitle")}</p>
      </header>

      <ActivityHistoryFiltersBar
        filters={filters}
        entities={entities}
        rangeInvalid={rangeInvalid}
        onChange={changeFilters}
      />

      <section
        className={`overflow-hidden rounded-2xl border border-border bg-card text-card-foreground transition-opacity ${
          fetching && !loading ? "opacity-70" : ""
        }`}
        aria-busy={fetching}
      >
        {content}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-3 text-sm text-muted-foreground">
          <span>{meta ? t("events", { count: meta.totalCount }) : ""}</span>
          <div className="flex items-center gap-2">
            <span>{t("page", { page: meta?.currentPage ?? page, pages: meta?.pageCount ?? 1 })}</span>
            <Button
              variant="outline"
              size="icon"
              aria-label={t("previous")}
              disabled={!meta?.previousPage}
              onClick={() => setPage((current) => current - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={t("next")}
              disabled={!meta?.nextPage}
              onClick={() => setPage((current) => current + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </footer>
      </section>

      <ActivityHistoryDetails event={selected} locale={locale} onClose={() => setSelected(null)} />
    </div>
  )
}
