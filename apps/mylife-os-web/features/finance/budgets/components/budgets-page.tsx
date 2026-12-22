"use client"

import { useState } from "react"
import { ArrowDownLeft, ArrowUpRight, PiggyBank, Settings2, Target } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Loading } from "@/components/common/loading"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { FinanceStatCard } from "@/components/finance/finance-stat-card"
import { formatMoney } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useCategories } from "@/features/finance/categories"
import { useBudget } from "../hooks/use-budget"
import { COMMON_NS, NS } from "../budgets.constants"
import type { BudgetPeriod, CategoryBudget } from "../budgets.types"
import { currentPeriod } from "../budgets.utils"
import { BucketCard } from "./bucket-card"
import { BudgetFormDialog } from "./budget-form-dialog"
import { CategoryBudgetDialog } from "./category-budget-dialog"
import { CategoryBudgetList } from "./category-budget-list"
import { MonthSwitcher } from "./month-switcher"

export default function BudgetsPage() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()

  const [period, setPeriod] = useState<BudgetPeriod>(currentPeriod)
  const [budgetFormOpen, setBudgetFormOpen] = useState(false)
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<CategoryBudget | null>(null)
  const [pendingDelete, setPendingDelete] = useState<CategoryBudget | null>(null)

  const { data, isLoading, isError, refetch, upsert, setCategoryBudget, deleteCategoryBudget } = useBudget(period)
  const { categories: expenseCategories } = useCategories({ type: "EXPENSE" })

  const budget = data?.budget ?? null
  const budgetedIds = new Set(data?.categories.map((c) => c.categoryId))
  const availableCategories = expenseCategories.filter((c) => !budgetedIds.has(c.id))
  const plannedExpense = data?.categories.reduce((sum, c) => sum + c.plannedAmount, 0) ?? 0

  return (
    <div className="space-y-5 p-4 md:p-6">
      <FinancePageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <>
            <MonthSwitcher period={period} onChange={setPeriod} />
            {budget && (
              <Button variant="outline" onClick={() => setBudgetFormOpen(true)}>
                <Settings2 className="size-4" />
                {t("editBudget")}
              </Button>
            )}
          </>
        }
      />

      {isError ? (
        <div className="rounded-2xl bg-card p-6 text-center">
          <p className="mb-3 text-sm text-destructive">{tc("loadError")}</p>
          <Button variant="outline" onClick={() => refetch()}>
            {tc("actions.retry")}
          </Button>
        </div>
      ) : isLoading || !data ? (
        <Loading />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-2 lg:grid-cols-4">
            <FinanceStatCard
              icon={Target}
              label={t("stats.plannedIncome")}
              value={budget ? formatMoney(budget.plannedIncomeAmount, locale) : "—"}
            />
            <FinanceStatCard icon={ArrowDownLeft} label={t("stats.actualIncome")} value={formatMoney(data.actual.income, locale)} tone="income" />
            <FinanceStatCard icon={ArrowUpRight} label={t("stats.actualExpense")} value={formatMoney(data.actual.expense, locale)} tone="expense" />
            <FinanceStatCard
              icon={PiggyBank}
              label={t("stats.leftToSpend")}
              value={budget ? formatMoney(budget.plannedIncomeAmount - data.actual.expense, locale) : "—"}
              hint={plannedExpense > 0 ? t("stats.categoryPlanned", { amount: formatMoney(plannedExpense, locale) }) : undefined}
              tone="savings"
            />
          </div>

          {!budget ? (
            <FinanceEmptyState
              icon={Target}
              title={t("noBudget")}
              action={<Button onClick={() => setBudgetFormOpen(true)}>{t("createBudget")}</Button>}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {data.buckets.map((bucket) => (
                  <BucketCard key={bucket.bucket} bucket={bucket} />
                ))}
              </div>

              <CategoryBudgetList
                items={data.categories}
                onAdd={() => {
                  setEditingCategory(null)
                  setCategoryDialogOpen(true)
                }}
                onEdit={(item) => {
                  setEditingCategory(item)
                  setCategoryDialogOpen(true)
                }}
                onDelete={setPendingDelete}
              />

              <CategoryBudgetDialog
                open={categoryDialogOpen}
                onOpenChange={setCategoryDialogOpen}
                monthlyBudgetId={budget.id}
                editing={editingCategory}
                availableCategories={availableCategories}
                onSave={setCategoryBudget}
              />
            </>
          )}
        </>
      )}

      <BudgetFormDialog
        open={budgetFormOpen}
        onOpenChange={setBudgetFormOpen}
        period={period}
        budget={budget}
        suggestedIncome={data?.actual.income ?? 0}
        onSave={upsert}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={t("categories.deleteTitle", { name: pendingDelete?.categoryName ?? "" })}
        description={t("categories.deleteDescription")}
        confirmLabel={tc("actions.delete")}
        cancelLabel={tc("actions.cancel")}
        variant="destructive"
        onConfirm={async () => {
          if (pendingDelete) await deleteCategoryBudget(pendingDelete.id).catch(() => undefined)
        }}
      />
    </div>
  )
}
