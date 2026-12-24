"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Disc3, History, Search, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { Loading } from "@/components/common/loading"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { MusicChip } from "@/components/music/music-chip"
import { LibraryPager } from "@/features/music/library"
import {
  HISTORY_RANGES,
  LIBRARY_SEARCH_MAX_LENGTH,
  LISTEN_END_STATUSES,
  type HistoryRange,
  type ListenEndStatus,
} from "@workspace/shared/schema/music"
import { COMMON_NS, HISTORY_PAGE_SIZE, LIBRARY_HREF, NS, SEARCH_DEBOUNCE_MS } from "../history.constants"
import type { HistoryEntry } from "../history.types"
import { useHistory, useHistoryMutations } from "../hooks/use-history"
import { HistoryList } from "./history-list"
import { HistoryStats } from "./history-stats"

export default function HistoryPage() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)

  const [range, setRange] = useState<HistoryRange>("ALL")
  const [status, setStatus] = useState<ListenEndStatus | undefined>(undefined)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [removing, setRemoving] = useState<HistoryEntry | null>(null)
  const [clearOpen, setClearOpen] = useState(false)

  // Debounce the search box so every key press does not hit the API.
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(id)
  }, [searchInput])

  const { entries, total, isLoading, isError, refetch, summary } = useHistory({ range, status, search }, page)
  const { remove, clear } = useHistoryMutations()

  const hasFilter = range !== "ALL" || Boolean(status || search.trim())

  return (
    <div className="space-y-5">
      <FinancePageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          // With a filter on, an empty list does not mean the history is empty.
          (total > 0 || hasFilter) && (
            <Button variant="outline" onClick={() => setClearOpen(true)} className="text-destructive hover:text-destructive">
              <Trash2 className="size-4" />
              {t("clearAll")}
            </Button>
          )
        }
      />

      <HistoryStats summary={summary} />

      <div className="flex flex-wrap items-center gap-2.5">
        <label className="relative min-w-44 flex-1">
          <span className="sr-only">{t("search")}</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t("search")}
            maxLength={LIBRARY_SEARCH_MAX_LENGTH}
            className="h-10 rounded-xl bg-card pl-9"
          />
        </label>
        <NativeSelect
          value={status ?? ""}
          onChange={(e) => {
            setStatus((e.target.value || undefined) as ListenEndStatus | undefined)
            setPage(1)
          }}
          aria-label={t("status.label")}
          className="[&_select]:h-10 [&_select]:rounded-xl [&_select]:bg-card"
        >
          <NativeSelectOption value="">{t("status.ALL")}</NativeSelectOption>
          {LISTEN_END_STATUSES.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {t(`status.${value}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      <div role="group" aria-label={t("range.label")} className="flex flex-wrap gap-2">
        {HISTORY_RANGES.map((value) => (
          <MusicChip
            key={value}
            active={range === value}
            onClick={() => {
              setRange(value)
              setPage(1)
            }}
          >
            {t(`range.${value}`)}
          </MusicChip>
        ))}
      </div>

      {isError ? (
        <div className="rounded-2xl bg-card py-8 text-center">
          <p className="mb-3 text-sm text-destructive">{tc("loadError")}</p>
          <Button variant="outline" onClick={refetch}>
            {tc("retry")}
          </Button>
        </div>
      ) : isLoading ? (
        <Loading />
      ) : entries.length === 0 ? (
        hasFilter ? (
          <p className="rounded-2xl bg-card p-10 text-center text-muted-foreground">{t("noMatch")}</p>
        ) : (
          <FinanceEmptyState
            icon={History}
            title={t("empty")}
            action={
              <Link href={LIBRARY_HREF} className={buttonVariants()}>
                <Disc3 className="size-4" />
                {t("openLibrary")}
              </Link>
            }
          />
        )
      ) : (
        <div className="rounded-2xl bg-card p-4 text-card-foreground md:p-5">
          <HistoryList entries={entries} onRemove={setRemoving} />
          <LibraryPager page={page} total={total} pageSize={HISTORY_PAGE_SIZE} onPage={setPage} />
        </div>
      )}

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={t("confirmRemove.title")}
        description={t("confirmRemove.description", { name: removing?.song.title ?? "" })}
        confirmLabel={t("confirmRemove.confirm")}
        cancelLabel={t("confirmRemove.cancel")}
        variant="destructive"
        onConfirm={async () => {
          if (!removing) return
          try {
            await remove(removing.id)
            // The last listen of a page is gone: show the page before it.
            if (entries.length === 1 && page > 1) setPage(page - 1)
          } catch {
            // The error toast is already shown.
            return false
          }
        }}
      />

      <ConfirmDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        title={t("confirmClear.title")}
        description={t("confirmClear.description")}
        confirmLabel={t("confirmClear.confirm")}
        cancelLabel={t("confirmClear.cancel")}
        variant="destructive"
        onConfirm={async () => {
          try {
            await clear()
            setPage(1)
          } catch {
            // The error toast is already shown.
            return false
          }
        }}
      />
    </div>
  )
}
