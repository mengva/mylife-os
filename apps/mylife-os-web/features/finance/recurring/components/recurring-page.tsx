"use client"

import { useState } from "react"
import { AlarmClock, CalendarClock, CalendarSync, Plus } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { cn } from "@workspace/ui/lib/utils"
import { TRANSACTION_TYPES, type ZodValidationRecordRecurring } from "@workspace/shared/schema/finance"
import { Loading } from "@/components/common/loading"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { FinanceStatCard } from "@/components/finance/finance-stat-card"
import { useAccounts } from "@/features/finance/accounts"
import { useCategories } from "@/features/finance/categories"
import { timezoneOffset } from "@/lib/dates/dates"
import { useRecurring } from "../hooks/use-recurring"
import { COMMON_NS, DUE_SOON_DAYS, NS } from "../recurring.constants"
import type { RecordTarget, RecurringItem, RecurringTypeFilter } from "../recurring.types"
import { countDue, dueState, sortByDue } from "../recurring.utils"
import { RecurringCard } from "./recurring-card"
import { RecurringFormDialog } from "./recurring-form-dialog"
import { RecurringHistoryDialog } from "./recurring-history-dialog"
import { RecurringRecordDialog } from "./recurring-record-dialog"

export default function RecurringPage() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)

  const [type, setType] = useState<RecurringTypeFilter>("ALL")
  const [showStopped, setShowStopped] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<RecurringItem | null>(null)
  const [recording, setRecording] = useState<RecordTarget | null>(null)
  const [historyItem, setHistoryItem] = useState<RecurringItem | null>(null)
  const [pendingDelete, setPendingDelete] = useState<RecurringItem | null>(null)

  const { items, isLoading, isError, refetch, isBusy, create, update, remove, record, skip, recordAgain } = useRecurring()
  const { accounts } = useAccounts(true)
  const { categories } = useCategories({ includeInactive: true })

  const counts = countDue(items)
  const visible = sortByDue(items).filter((item) => {
    const { status } = dueState(item)
    return (type === "ALL" || item.type === type) && (showStopped || (status !== "PAUSED" && status !== "ENDED"))
  })

  const openNew = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const setActive = (item: RecurringItem, isActive: boolean) =>
    update({ recurringExpenseId: item.id, isActive, timezoneOffset: timezoneOffset() }).catch(() => undefined)

  const saveRecord = ({ recurringExpenseId, dueDate, ...values }: ZodValidationRecordRecurring) =>
    recording?.logId
      ? recordAgain({ recurringExpenseLogId: recording.logId, ...values })
      : record({ recurringExpenseId, dueDate, ...values })

  return (
    <div className="space-y-5">
      <FinancePageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button onClick={openNew}>
            <Plus className="size-4" />
            {t("newItem")}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-3">
        <FinanceStatCard icon={AlarmClock} label={t("stats.overdue")} value={String(counts.overdue)} tone="expense" />
        <FinanceStatCard icon={CalendarClock} label={t("stats.soon", { count: DUE_SOON_DAYS })} value={String(counts.soon)} tone="wants" />
        <FinanceStatCard icon={CalendarSync} label={t("stats.running")} value={`${counts.running} / ${items.length}`} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" className="inline-flex rounded-xl bg-muted p-1">
          {(["ALL", ...TRANSACTION_TYPES] as const).map((value) => (
            <button
              key={value}
              role="tab"
              type="button"
              aria-selected={type === value}
              onClick={() => setType(value)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                type === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {value === "ALL" ? t("filters.all") : tc(`transactionType.${value}`)}
            </button>
          ))}
        </div>
        <label className="flex w-fit items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" className="size-4 accent-primary" checked={showStopped} onChange={(e) => setShowStopped(e.target.checked)} />
          {t("filters.showStopped")}
        </label>
      </div>

      {isError ? (
        <div className="rounded-2xl bg-card p-6 text-center">
          <p className="mb-3 text-sm text-destructive">{tc("loadError")}</p>
          <Button variant="outline" onClick={() => refetch()}>
            {tc("actions.retry")}
          </Button>
        </div>
      ) : isLoading ? (
        <Loading />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-4">
          {visible.length === 0 ? (
            <FinanceEmptyState
              icon={CalendarSync}
              title={items.length === 0 ? t("empty") : t("emptyFiltered")}
              action={
                items.length === 0 && (
                  <Button onClick={openNew}>
                    <Plus className="size-4" />
                    {t("newItem")}
                  </Button>
                )
              }
            />
          ) : (
            visible.map((item) => (
              <RecurringCard
                key={item.id}
                item={item}
                disabled={isBusy}
                onRecord={() => item.nextDueDate && setRecording({ item, dueDate: item.nextDueDate })}
                onSkip={() => {
                  if (item.nextDueDate) skip({ recurringExpenseId: item.id, dueDate: item.nextDueDate }).catch(() => undefined)
                }}
                onPauseChange={(isActive) => setActive(item, isActive)}
                onHistory={() => setHistoryItem(item)}
                onEdit={() => {
                  setEditing(item)
                  setFormOpen(true)
                }}
                onDelete={() => setPendingDelete(item)}
              />
            ))
          )}
        </div>
      )}

      <RecurringFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        item={editing}
        accounts={accounts}
        categories={categories}
        onSave={(values) => (editing ? update({ recurringExpenseId: editing.id, ...values }) : create(values))}
      />

      <RecurringHistoryDialog
        item={historyItem}
        onOpenChange={(open) => !open && setHistoryItem(null)}
        onRecord={(item, log) => {
          // One dialog at a time.
          setHistoryItem(null)
          setRecording({ item, dueDate: log.dueDate, logId: log.id })
        }}
      />

      <RecurringRecordDialog
        target={recording}
        accounts={accounts}
        onOpenChange={(open) => !open && setRecording(null)}
        onSave={saveRecord}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={t("deleteTitle", { name: pendingDelete?.title ?? "" })}
        description={t("deleteDescription")}
        confirmLabel={tc("actions.delete")}
        cancelLabel={tc("actions.cancel")}
        variant="destructive"
        onConfirm={async () => {
          if (pendingDelete) await remove(pendingDelete.id).catch(() => undefined)
        }}
      />
    </div>
  )
}
