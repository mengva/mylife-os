"use client"

import { Pencil, Plus, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { categoryColorClass } from "@/components/finance/category-color"
import { MoneyText } from "@/components/finance/money-text"
import { COMMON_NS, NS } from "../budgets.constants"
import type { CategoryBudget } from "../budgets.types"
import { usagePercent } from "../budgets.utils"
import { UsageBar } from "./usage-bar"

interface Props {
  items: CategoryBudget[]
  currencyCode: string
  /** Another month or currency is loading: these rows are about to be replaced. */
  disabled: boolean
  onAdd: () => void
  onEdit: (item: CategoryBudget) => void
  onDelete: (item: CategoryBudget) => void
}

export function CategoryBudgetList({ items, currencyCode, disabled, onAdd, onEdit, onDelete }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)

  return (
    <section className="rounded-2xl border border-border bg-card p-4 text-card-foreground">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-semibold">{t("categories.title")}</h2>
        <Button size="sm" variant="outline" disabled={disabled} onClick={onAdd}>
          <Plus className="size-3.5" />
          {t("categories.add")}
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{t("categories.empty")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => {
            const percent = usagePercent(item.spent, item.plannedAmount)
            return (
              <li key={item.id} className="flex items-center gap-3 py-3">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl text-lg", categoryColorClass(item.categoryColor).soft)}>
                  {item.categoryIcon || "🏷️"}
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{item.categoryName}</span>
                    <span className="shrink-0 text-muted-foreground">
                      <MoneyText amount={item.spent} currencyCode={currencyCode} className={cn(percent > 100 && "text-expense")} /> /{" "}
                      <MoneyText amount={item.plannedAmount} currencyCode={currencyCode} />
                    </span>
                  </div>
                  <UsageBar percent={percent} />
                </div>
                <div className="flex shrink-0 gap-0.5">
                  <Button size="icon-sm" variant="ghost" disabled={disabled} onClick={() => onEdit(item)} title={tc("actions.edit")}>
                    <Pencil className="size-3.5" />
                    <span className="sr-only">{tc("actions.edit")}</span>
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    disabled={disabled}
                    onClick={() => onDelete(item)}
                    title={tc("actions.delete")}
                  >
                    <Trash2 className="size-3.5" />
                    <span className="sr-only">{tc("actions.delete")}</span>
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
