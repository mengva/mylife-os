"use client"

import { Suspense, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { AlarmClock, ArrowDownLeft, ArrowUpRight, HandCoins, Plus, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { cn } from "@workspace/ui/lib/utils"
import { DEBT_DIRECTIONS, DEBT_STATUSES } from "@workspace/shared/schema/finance"
import { zodValidationContactId } from "@workspace/shared/schema/common"
import { Loading } from "@/components/common/loading"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { FinanceStatCard } from "@/components/finance/finance-stat-card"
import { formatMoneyTotals } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useAccounts, useDefaultCurrency } from "@/features/finance/accounts"
import { ContactAvatar, useContact } from "@/features/finance/contacts"
import { DEBTS_CONTACT_PARAM } from "@/lib/finance/finance-links"
import { useDebts } from "../hooks/use-debts"
import { COMMON_NS, NS } from "../debts.constants"
import type { Debt, DebtDirectionFilter, DebtStatusFilter } from "../debts.types"
import { DebtCard } from "./debt-card"
import { DebtFormDialog } from "./debt-form-dialog"
import { DebtHistoryDialog } from "./debt-history-dialog"
import { DebtPaymentDialog } from "./debt-payment-dialog"

export default function DebtsPage() {
  // useSearchParams needs a Suspense boundary in the App Router.
  return (
    <Suspense fallback={<Loading />}>
      <DebtsView />
    </Suspense>
  )
}

function DebtsView() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  // ?contact=<id> from a contact card. A malformed id is ignored (all debts are shown).
  const contactParam = searchParams.get(DEBTS_CONTACT_PARAM)
  const contactId = contactParam && zodValidationContactId.safeParse(contactParam).success ? contactParam : null
  const filterContact = useContact(contactId)

  const [direction, setDirection] = useState<DebtDirectionFilter>("ALL")
  // Coming from a contact: every debt with them, paid ones too (the card counts them all).
  const [status, setStatus] = useState<DebtStatusFilter>(contactId ? "ALL" : "ACTIVE")
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Debt | null>(null)
  const [paying, setPaying] = useState<Debt | null>(null)
  const [historyId, setHistoryId] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Debt | null>(null)

  const { debts, totals, isLoading, isError, refetch, create, update, remove, addPayment, removePayment } = useDebts(
    direction,
    status,
    contactId
  )

  const showAllDebts = () => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete(DEBTS_CONTACT_PARAM)
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }
  const { accounts } = useAccounts(false)
  const defaultCurrency = useDefaultCurrency()
  const totalOf = (side: "iOwe" | "owedToMe") =>
    formatMoneyTotals(totals.map((total) => ({ amount: total[side], currencyCode: total.currencyCode })), locale, defaultCurrency)
  const overdue = debts.filter((d) => d.isOverdue).length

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
            {t("newDebt")}
          </Button>
        }
      />

      {contactId && (
        <div className="flex w-fit max-w-full items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-1.5 text-sm">
          {filterContact.contact ? (
            <ContactAvatar name={filterContact.contact.name} imageUrl={filterContact.contact.avatar?.url ?? null} size="sm" />
          ) : (
            <span className="size-6 shrink-0 rounded-full bg-muted" aria-hidden />
          )}
          <span className="truncate font-medium">
            {filterContact.contact
              ? t("filters.withContact", { name: filterContact.contact.name })
              : filterContact.isLoading
                ? "…"
                : t("filters.withUnknownContact")}
          </span>
          <button
            type="button"
            onClick={showAllDebts}
            aria-label={t("filters.showAll")}
            title={t("filters.showAll")}
            className="grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-3">
        <FinanceStatCard icon={ArrowUpRight} label={t("stats.iOwe")} value={totalOf("iOwe")} tone="expense" />
        <FinanceStatCard icon={ArrowDownLeft} label={t("stats.owedToMe")} value={totalOf("owedToMe")} tone="income" />
        <FinanceStatCard icon={AlarmClock} label={t("stats.overdue")} value={String(overdue)} tone="wants" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" className="inline-flex rounded-xl bg-muted p-1">
          {(["ALL", ...DEBT_DIRECTIONS] as const).map((value) => (
            <button
              key={value}
              role="tab"
              type="button"
              aria-selected={direction === value}
              onClick={() => setDirection(value)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                direction === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {value === "ALL" ? t("filters.all") : tc(`debtDirection.${value}`)}
            </button>
          ))}
        </div>
        <NativeSelect aria-label={t("filters.status")} value={status} onChange={(e) => setStatus(e.target.value as DebtStatusFilter)}>
          <NativeSelectOption value="ALL">{t("filters.allStatuses")}</NativeSelectOption>
          {DEBT_STATUSES.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {tc(`debtStatus.${value}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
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
          {debts.length === 0 ? (
            <FinanceEmptyState icon={HandCoins} title={t("empty")} />
          ) : (
            debts.map((debt) => (
              <DebtCard
                key={debt.id}
                debt={debt}
                onPay={() => setPaying(debt)}
                onHistory={() => setHistoryId(debt.id)}
                onEdit={() => {
                  setEditing(debt)
                  setFormOpen(true)
                }}
                onDelete={() => setPendingDelete(debt)}
              />
            ))
          )}
        </div>
      )}

      <DebtFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        debt={editing}
        onCreate={create}
        onUpdate={(debt, values, nextStatus) => update({ debtId: debt.id, ...values, status: nextStatus })}
      />

      <DebtPaymentDialog debt={paying} accounts={accounts} onOpenChange={(open) => !open && setPaying(null)} onSave={addPayment} />

      <DebtHistoryDialog debtId={historyId} onOpenChange={(open) => !open && setHistoryId(null)} onDeletePayment={removePayment} />

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={t("deleteTitle", { name: pendingDelete?.personName ?? "" })}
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
