"use client"

import { useState } from "react"
import { Goal, PiggyBank, Plus, Trophy } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Loading } from "@/components/common/loading"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { FinanceStatCard } from "@/components/finance/finance-stat-card"
import { formatMoneyTotals } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useAccounts, useDefaultCurrency } from "@/features/finance/accounts"
import { useSavings } from "../hooks/use-savings"
import { COMMON_NS, NS } from "../savings.constants"
import type { ContributionMode, SavingsGoal } from "../savings.types"
import { ContributionDialog } from "./contribution-dialog"
import { overallProgress } from "../savings.utils"
import { SavingsGoalCard } from "./savings-goal-card"
import { SavingsGoalFormDialog } from "./savings-goal-form-dialog"
import { SavingsHistoryDialog } from "./savings-history-dialog"

export default function SavingsPage() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()

  const [showCompleted, setShowCompleted] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<SavingsGoal | null>(null)
  const [contributing, setContributing] = useState<{ goal: SavingsGoal; mode: ContributionMode } | null>(null)
  const [historyGoalId, setHistoryGoalId] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<SavingsGoal | null>(null)

  const { goals, totals, completedCount, isLoading, isError, refetch, create, update, remove, addContribution, removeContribution } =
    useSavings()
  const { accounts } = useAccounts(false)
  const defaultCurrency = useDefaultCurrency()
  const visible = showCompleted ? goals : goals.filter((g) => !g.isCompleted)
  const totalOf = (side: "saved" | "target") =>
    formatMoneyTotals(totals.map((total) => ({ amount: total[side], currencyCode: total.currencyCode })), locale, defaultCurrency)
  // Amounts in different currencies are not added, so each currency has its own percentage.
  const overall =
    totals.length > 1
      ? totals.map((total) => `${total.currencyCode} ${overallProgress(total)}%`).join(" · ")
      : t("stats.overall", { percent: overallProgress(totals[0]) })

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
            {t("newGoal")}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-3">
        <FinanceStatCard icon={PiggyBank} label={t("stats.saved")} value={totalOf("saved")} hint={overall} tone="savings" />
        <FinanceStatCard icon={Goal} label={t("stats.target")} value={totalOf("target")} />
        <FinanceStatCard icon={Trophy} label={t("stats.completed")} value={`${completedCount} / ${goals.length}`} tone="income" />
      </div>

      <label className="flex w-fit items-center gap-2 text-sm text-muted-foreground">
        <input type="checkbox" className="size-4 accent-primary" checked={showCompleted} onChange={(e) => setShowCompleted(e.target.checked)} />
        {t("showCompleted")}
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
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-4">
          {visible.length === 0 ? (
            <FinanceEmptyState
              icon={PiggyBank}
              title={t("empty")}
              action={
                <Button onClick={openNew}>
                  <Plus className="size-4" />
                  {t("newGoal")}
                </Button>
              }
            />
          ) : (
            visible.map((goal) => (
              <SavingsGoalCard
                key={goal.id}
                goal={goal}
                onContribute={(mode) => setContributing({ goal, mode })}
                onHistory={() => setHistoryGoalId(goal.id)}
                onEdit={() => {
                  setEditing(goal)
                  setFormOpen(true)
                }}
                onDelete={() => setPendingDelete(goal)}
              />
            ))
          )}
        </div>
      )}

      <SavingsGoalFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        goal={editing}
        onSave={(values) => (editing ? update({ savingsGoalId: editing.id, ...values }) : create(values))}
      />

      <ContributionDialog
        goal={contributing?.goal ?? null}
        mode={contributing?.mode ?? "DEPOSIT"}
        accounts={accounts}
        onOpenChange={(open) => !open && setContributing(null)}
        onSave={addContribution}
      />

      <SavingsHistoryDialog
        savingsGoalId={historyGoalId}
        onOpenChange={(open) => !open && setHistoryGoalId(null)}
        onDeleteContribution={removeContribution}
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
