"use client"

import { CalendarClock, History, Minus, Pencil, Plus, Trash2, Trophy } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { MoneyText } from "@/components/finance/money-text"
import { formatDateOnly, roundAmount } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { COMMON_NS, NS } from "../savings.constants"
import type { ContributionMode, SavingsGoal } from "../savings.types"
import { daysUntil } from "../savings.utils"

interface Props {
  goal: SavingsGoal
  onContribute: (mode: ContributionMode) => void
  onHistory: () => void
  onEdit: () => void
  onDelete: () => void
}

export function SavingsGoalCard({ goal, onContribute, onHistory, onEdit, onDelete }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const days = goal.targetDate ? daysUntil(goal.targetDate) : null
  const remaining = Math.max(0, roundAmount(goal.targetAmount - goal.savedAmount))

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground">
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-xl",
            goal.isCompleted ? "bg-income/15 text-income" : "bg-savings/15 text-savings"
          )}
        >
          {goal.isCompleted ? <Trophy className="size-5" /> : <span className="text-sm font-bold">{goal.progress}%</span>}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{goal.title}</h3>
          {goal.description && <p className="line-clamp-2 text-sm text-muted-foreground">{goal.description}</p>}
        </div>
        {goal.isCompleted && (
          <span className="rounded-full bg-income/15 px-2 py-0.5 text-xs font-medium text-income">{t("completed")}</span>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <MoneyText amount={goal.savedAmount} currencyCode={goal.currencyCode} className="text-xl font-bold" />
          <small className="text-muted-foreground">
            {t("of")} <MoneyText amount={goal.targetAmount} currencyCode={goal.currencyCode} />
          </small>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full", goal.isCompleted ? "bg-income" : "bg-savings")}
            style={{ width: `${goal.progress}%` }}
          />
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
          <span>
            {t("remaining")}: <MoneyText amount={remaining} currencyCode={goal.currencyCode} />
          </span>
          {goal.targetDate && (
            <span className={cn("inline-flex items-center gap-1", days !== null && days < 0 && !goal.isCompleted && "text-expense")}>
              <CalendarClock className="size-3" />
              {formatDateOnly(goal.targetDate, locale)}
              {!goal.isCompleted && days !== null && (
                <> · {days >= 0 ? t("daysLeft", { count: days }) : t("daysOverdue", { count: -days })}</>
              )}
            </span>
          )}
        </div>
      </div>

      <div className="mt-auto flex flex-wrap gap-1 border-t border-border pt-3">
        <Button size="sm" onClick={() => onContribute("DEPOSIT")}>
          <Plus className="size-3.5" />
          {t("deposit")}
        </Button>
        <Button size="sm" variant="outline" onClick={() => onContribute("WITHDRAW")} disabled={goal.savedAmount <= 0}>
          <Minus className="size-3.5" />
          {t("withdraw")}
        </Button>
        <Button size="icon-sm" variant="ghost" className="ml-auto" onClick={onHistory} title={t("history")}>
          <History className="size-3.5" />
          <span className="sr-only">{t("history")}</span>
        </Button>
        <Button size="icon-sm" variant="ghost" onClick={onEdit} title={tc("actions.edit")}>
          <Pencil className="size-3.5" />
          <span className="sr-only">{tc("actions.edit")}</span>
        </Button>
        <Button size="icon-sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={onDelete} title={tc("actions.delete")}>
          <Trash2 className="size-3.5" />
          <span className="sr-only">{tc("actions.delete")}</span>
        </Button>
      </div>
    </article>
  )
}
