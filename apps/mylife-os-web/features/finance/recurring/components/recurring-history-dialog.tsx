"use client"

import { useState } from "react"
import { Check } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Loading } from "@/components/common/loading"
import { MoneyText } from "@/components/finance/money-text"
import { formatDateOnly } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useRecurringHistory } from "../hooks/use-recurring"
import { COMMON_NS, NS } from "../recurring.constants"
import type { RecurringItem, RecurringLog } from "../recurring.types"

interface Props {
  item: RecurringItem | null
  onOpenChange: (open: boolean) => void
  onRecord: (item: RecurringItem, log: RecurringLog) => void
}

export function RecurringHistoryDialog({ item, onOpenChange, onRecord }: Props) {
  const { t } = useT(NS)

  return (
    <Dialog open={item !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? t("history.title", { name: item.title }) : t("history.open")}</DialogTitle>
        </DialogHeader>
        {/* Keyed by item, so another one starts on its first page. */}
        {item && <HistoryList key={item.id} item={item} onRecord={(log) => onRecord(item, log)} />}
      </DialogContent>
    </Dialog>
  )
}

function HistoryList({ item, onRecord }: { item: RecurringItem; onRecord: (log: RecurringLog) => void }) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const [page, setPage] = useState(1)
  const { logs, pages, isLoading, isError, refetch } = useRecurringHistory(item.id, page)

  if (isLoading) return <Loading />
  if (isError) {
    return (
      <div className="py-6 text-center">
        <p className="mb-3 text-sm text-destructive">{tc("loadError")}</p>
        <Button variant="outline" onClick={() => refetch()}>
          {tc("actions.retry")}
        </Button>
      </div>
    )
  }
  if (logs.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{t("history.empty")}</p>

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-border">
        {logs.map((log) => (
          <li key={log.id} className="flex items-center gap-3 py-2.5">
            <span className="w-24 shrink-0 text-sm text-muted-foreground">{formatDateOnly(log.dueDate, locale)}</span>
            {log.transaction ? (
              <>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block truncate">{log.transaction.accountName}</span>
                  <small className="block truncate text-xs text-muted-foreground">
                    {t("history.recordedOn", { date: formatDateOnly(log.transaction.transactionAt, locale) })}
                  </small>
                </span>
                <MoneyText
                  amount={log.transaction.amount}
                  currencyCode={log.transaction.currencyCode}
                  className="shrink-0 font-semibold"
                />
              </>
            ) : (
              <>
                <span className="min-w-0 flex-1 text-sm text-muted-foreground">{t("history.noTransaction")}</span>
                <Button size="sm" variant="outline" onClick={() => onRecord(log)}>
                  <Check className="size-3.5" />
                  {t("record")}
                </Button>
              </>
            )}
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            {tc("pagination.previous")}
          </Button>
          <span className="text-muted-foreground">{tc("pagination.page", { page, pages })}</span>
          <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            {tc("pagination.next")}
          </Button>
        </div>
      )}
    </div>
  )
}
