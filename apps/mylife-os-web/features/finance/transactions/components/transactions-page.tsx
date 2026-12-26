"use client"

import { useState } from "react"
import { ArrowDownLeft, ArrowUpRight, Plus, Receipt, Scale } from "lucide-react"
import { useT } from "next-i18next/client"
import { useDebounce } from "use-debounce"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Loading } from "@/components/common/loading"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { FinanceStatCard } from "@/components/finance/finance-stat-card"
import { formatDateOnly, formatMoneyTotals } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useAccounts, useDefaultCurrency } from "@/features/finance/accounts"
import { useCategories } from "@/features/finance/categories"
import { useAttachReceipts } from "../hooks/use-receipts"
import { useTransactions } from "../hooks/use-transactions"
import { COMMON_NS, NS, SEARCH_DEBOUNCE_MS, TRANSACTIONS_PAGE_SIZE } from "../transactions.constants"
import type { Transaction, TransactionFilters as Filters } from "../transactions.types"
import { firstDayOfMonth, groupByDate } from "../transactions.utils"
import { ReceiptsDialog } from "./receipts-dialog"
import { TransactionFilters } from "./transaction-filters"
import { TransactionFormDialog } from "./transaction-form-dialog"
import { TransactionRow } from "./transaction-row"

const initialFilters = (): Filters => ({
  type: "ALL",
  accountId: "",
  categoryId: "",
  from: firstDayOfMonth(),
  to: "",
  search: "",
})

export default function TransactionsPage() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()

  const [filters, setFilters] = useState<Filters>(initialFilters)
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null)
  const [receiptsOpen, setReceiptsOpen] = useState(false)
  const [receiptsOf, setReceiptsOf] = useState<Transaction | null>(null)
  const { attach, stateOf } = useAttachReceipts()
  const [debouncedSearch] = useDebounce(filters.search, SEARCH_DEBOUNCE_MS)

  const { accounts } = useAccounts(true)
  const { categories } = useCategories({ includeInactive: true })
  const { items, total, totals, isLoading, isError, refetch, create, update, remove } = useTransactions(
    { ...filters, search: debouncedSearch },
    page
  )

  const defaultCurrency = useDefaultCurrency()
  const totalOf = (side: "income" | "expense" | "net") =>
    formatMoneyTotals(totals.map((total) => ({ amount: total[side], currencyCode: total.currencyCode })), locale, defaultCurrency)

  const pages = Math.max(1, Math.ceil(total / TRANSACTIONS_PAGE_SIZE))
  const groups = groupByDate(items)

  const changeFilters = (patch: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...patch }))
    setPage(1)
  }

  const openNew = () => {
    setEditing(null)
    setFormOpen(true)
  }

  return (
    <div className="space-y-5">
      <FinancePageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button onClick={openNew}>
            <Plus className="size-4" />
            {t("newTransaction")}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-3">
        <FinanceStatCard icon={ArrowDownLeft} label={t("stats.income")} value={totalOf("income")} tone="income" />
        <FinanceStatCard icon={ArrowUpRight} label={t("stats.expense")} value={totalOf("expense")} tone="expense" />
        <FinanceStatCard icon={Scale} label={t("stats.net")} value={totalOf("net")} hint={t("stats.count", { count: total })} />
      </div>

      <TransactionFilters
        filters={filters}
        onChange={changeFilters}
        onReset={() => {
          setFilters(initialFilters())
          setPage(1)
        }}
        accounts={accounts}
        categories={categories}
      />

      {isError ? (
        <div className="rounded-2xl bg-card p-6 text-center">
          <p className="mb-3 text-sm text-destructive">{tc("loadError")}</p>
          <Button variant="outline" onClick={() => refetch()}>
            {tc("actions.retry")}
          </Button>
        </div>
      ) : isLoading ? (
        <Loading />
      ) : items.length === 0 ? (
        <FinanceEmptyState
          icon={Receipt}
          title={t("empty")}
          action={
            <Button onClick={openNew}>
              <Plus className="size-4" />
              {t("newTransaction")}
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <section key={group.date} className="rounded-2xl border border-border bg-card px-4 py-2 text-card-foreground">
              <h2 className="border-b border-border py-2 text-sm font-semibold text-muted-foreground">
                {formatDateOnly(group.date)}
              </h2>
              <ul className="divide-y divide-border">
                {group.items.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    transaction={tx}
                    onOpen={
                      tx.isDebtPayment || tx.isSavingsContribution
                        ? undefined
                        : () => {
                          setEditing(tx)
                          setFormOpen(true)
                        }
                    }
                    onDelete={() => setPendingDelete(tx)}
                    onReceipts={() => {
                      setReceiptsOf(tx)
                      setReceiptsOpen(true)
                    }}
                  />
                ))}
              </ul>
            </section>
          ))}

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
      )}

      <TransactionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        transaction={editing}
        accounts={accounts}
        categories={categories}
        onSave={async (values, receipts) => {
          const saved = await (editing ? update({ transactionId: editing.id, ...values }) : create(values))
          // Not awaited: the form closes and a toast shows the progress.
          void attach(saved.data.id, receipts)
        }}
      />

      <ReceiptsDialog
        open={receiptsOpen}
        onOpenChange={setReceiptsOpen}
        transaction={receiptsOf}
        onAttach={(transactionId, files) => void attach(transactionId, files)}
        attachState={receiptsOf ? stateOf(receiptsOf.id) : undefined}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={tc("deleteTitle")}
        description={tc("deleteDescription")}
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
