"use client"

import { useState } from "react"
import { ArrowDownLeft, ArrowUpRight, PiggyBank, Settings2, Target } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { NativeSelect } from "@workspace/ui/components/native-select"
import { Loading } from "@/components/common/loading"
import { CurrencyOptions } from "@/components/finance/currency-options"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { FinanceStatCard } from "@/components/finance/finance-stat-card"
import { formatMoney, roundAmount } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useDefaultCurrency } from "@/features/finance/accounts"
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
  const defaultCurrency = useDefaultCurrency()
  const [chosenCurrency, setChosenCurrency] = useState<string | null>(null)
  const currencyCode = chosenCurrency ?? defaultCurrency
  const [budgetFormOpen, setBudgetFormOpen] = useState(false)
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<CategoryBudget | null>(null)
  const [pendingDelete, setPendingDelete] = useState<CategoryBudget | null>(null)

  const { data, isLoading, isStale, isError, refetch, upsert, setCategoryBudget, deleteCategoryBudget } = useBudget(period, currencyCode)
  const { categories: expenseCategories } = useCategories({ type: "EXPENSE" })

  const budget = data?.budget ?? null
  const budgetedIds = new Set(data?.categories.map((c) => c.categoryId))
  const availableCategories = expenseCategories.filter((c) => !budgetedIds.has(c.id))
  const plannedExpense = roundAmount(data?.categories.reduce((sum, c) => sum + c.plannedAmount, 0) ?? 0)
  // The currency of the amounts on screen (the new one is still loading right after a change).
  const money = (amount: number) => formatMoney(amount, locale, data?.currencyCode)

  return (
    <div className="space-y-5">
      <FinancePageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <>
            <NativeSelect aria-label={tc("fields.currency")} value={currencyCode} onChange={(e) => setChosenCurrency(e.target.value)}>
              <CurrencyOptions />
            </NativeSelect>
            <MonthSwitcher period={period} onChange={setPeriod} />
            {budget && (
              <Button variant="outline" disabled={isStale} onClick={() => setBudgetFormOpen(true)}>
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
              value={budget ? money(budget.plannedIncomeAmount) : "—"}
            />
            <FinanceStatCard icon={ArrowDownLeft} label={t("stats.actualIncome")} value={money(data.actual.income)} tone="income" />
            <FinanceStatCard icon={ArrowUpRight} label={t("stats.actualExpense")} value={money(data.actual.expense)} tone="expense" />
            <FinanceStatCard
              icon={PiggyBank}
              label={t("stats.leftToSpend")}
              value={budget ? money(roundAmount(budget.plannedIncomeAmount - data.actual.expense)) : "—"}
              hint={plannedExpense > 0 ? t("stats.categoryPlanned", { amount: money(plannedExpense) }) : undefined}
              tone="savings"
            />
          </div>

          {!budget ? (
            <FinanceEmptyState
              icon={Target}
              title={t("noBudget")}
              action={<Button disabled={isStale} onClick={() => setBudgetFormOpen(true)}>{t("createBudget")}</Button>}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {data.buckets.map((bucket) => (
                  <BucketCard key={bucket.bucket} bucket={bucket} currencyCode={data.currencyCode} />
                ))}
              </div>

              <CategoryBudgetList
                items={data.categories}
                currencyCode={data.currencyCode}
                disabled={isStale}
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
                currencyCode={data.currencyCode}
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
        currencyCode={currencyCode}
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
