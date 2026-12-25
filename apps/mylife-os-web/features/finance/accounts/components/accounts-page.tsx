"use client"

import { useState } from "react"
import { ArrowRightLeft, Landmark, Plus, Star, Wallet } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Loading } from "@/components/common/loading"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { FinanceStatCard } from "@/components/finance/finance-stat-card"
import { formatMoneyTotals } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useAccounts, useTransfers } from "../hooks/use-accounts"
import { useDefaultCurrency } from "../hooks/use-default-currency"
import { COMMON_NS, NS } from "../accounts.constants"
import type { FinanceAccount, Transfer } from "../accounts.types"
import { AccountCard } from "./account-card"
import { AccountFormDialog } from "./account-form-dialog"
import { TransferFormDialog } from "./transfer-form-dialog"
import { TransferList } from "./transfer-list"

type PendingDelete = { kind: "account"; item: FinanceAccount } | { kind: "transfer"; item: Transfer }

export default function AccountsPage() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()

  const [showArchived, setShowArchived] = useState(false)
  const [transferPage, setTransferPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<FinanceAccount | null>(null)
  const [transferOpen, setTransferOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)

  const { accounts, totals, isLoading, isError, refetch, create, update, remove } = useAccounts(showArchived)
  const transfers = useTransfers(transferPage)
  const defaultCurrency = useDefaultCurrency()

  const activeAccounts = accounts.filter((a) => a.isActive)
  const defaultAccount = accounts.find((a) => a.isDefault)

  const openNew = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!pendingDelete) return
    try {
      if (pendingDelete.kind === "account") await remove(pendingDelete.item.id)
      else await transfers.remove(pendingDelete.item.id)
    } catch {
      // Error toast already shown (for example: the account still has transactions).
    }
  }

  return (
    <div className="space-y-5">
      <FinancePageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <>
            <Button variant="outline" onClick={() => setTransferOpen(true)}>
              <ArrowRightLeft className="size-4" />
              {t("transfer.button")}
            </Button>
            <Button onClick={openNew}>
              <Plus className="size-4" />
              {t("newAccount")}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-3">
        <FinanceStatCard
          icon={Wallet}
          label={t("stats.totalBalance")}
          value={formatMoneyTotals(totals.map((total) => ({ amount: total.balance, currencyCode: total.currencyCode })), locale, defaultCurrency)}
        />
        <FinanceStatCard icon={Landmark} label={t("stats.activeAccounts")} value={String(activeAccounts.length)} tone="needs" />
        <FinanceStatCard icon={Star} label={t("stats.defaultAccount")} value={defaultAccount?.name ?? "—"} tone="savings" />
      </div>

      <label className="flex w-fit items-center gap-2 text-sm text-muted-foreground">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={showArchived}
          onChange={(e) => setShowArchived(e.target.checked)}
        />
        {t("showArchived")}
      </label>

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
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
          {accounts.length === 0 ? (
            <FinanceEmptyState
              icon={Wallet}
              title={t("empty")}
              action={
                <Button onClick={openNew}>
                  <Plus className="size-4" />
                  {t("newAccount")}
                </Button>
              }
            />
          ) : (
            accounts.map((account) => (
              <AccountCard
                key={account.id}
                account={account}
                onEdit={() => {
                  setEditing(account)
                  setFormOpen(true)
                }}
                onSetDefault={() => update({ accountId: account.id, isDefault: true }).catch(() => undefined)}
                onToggleActive={() => update({ accountId: account.id, isActive: !account.isActive }).catch(() => undefined)}
                onDelete={() => setPendingDelete({ kind: "account", item: account })}
              />
            ))
          )}
        </div>
      )}

      <TransferList
        transfers={transfers.transfers}
        total={transfers.total}
        page={transferPage}
        onPage={setTransferPage}
        onDelete={(item) => setPendingDelete({ kind: "transfer", item })}
      />

      <AccountFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        account={editing}
        onSave={(values) => (editing ? update({ accountId: editing.id, ...values }) : create(values))}
      />

      <TransferFormDialog open={transferOpen} onOpenChange={setTransferOpen} accounts={accounts} onSave={transfers.create} />

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={pendingDelete?.kind === "account" ? t("deleteAccountTitle", { name: pendingDelete.item.name }) : tc("deleteTitle")}
        description={pendingDelete?.kind === "account" ? t("deleteAccountDescription") : tc("deleteDescription")}
        confirmLabel={tc("actions.delete")}
        cancelLabel={tc("actions.cancel")}
        variant="destructive"
        onConfirm={confirmDelete}
      />
    </div>
  )
}
