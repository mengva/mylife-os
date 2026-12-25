"use client"

import { CalendarClock, CalendarSync, Check, History, Pause, Pencil, Play, SkipForward, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { MoneyText } from "@/components/finance/money-text"
import { formatDateOnly } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { COMMON_NS, NS } from "../recurring.constants"
import type { RecurringItem } from "../recurring.types"
import { dueState } from "../recurring.utils"

interface Props {
  item: RecurringItem
  /** Another change is being saved: the quick buttons wait. */
  disabled: boolean
  onRecord: () => void
  onSkip: () => void
  onPauseChange: (isActive: boolean) => void
  onHistory: () => void
  onEdit: () => void
  onDelete: () => void
}

export function RecurringCard({ item, disabled, onRecord, onSkip, onPauseChange, onHistory, onEdit, onDelete }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const isIncome = item.type === "INCOME"
  const { status, days } = dueState(item)
  const isRunning = status === "OVERDUE" || status === "TODAY" || status === "UPCOMING"
  const date = formatDateOnly(status === "ENDED" ? item.endDate : item.nextDueDate, locale)
  const details = [item.category?.name ?? tc("noCategory"), item.account?.name ?? t("noAccount")].join(" · ")

  return (
    <article
      className={cn(
        "flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground",
        status === "OVERDUE" && "border-expense/50"
      )}
    >
      <div className={cn("flex items-start gap-3", !isRunning && "opacity-70")}>
        <div
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-xl",
            isIncome ? "bg-income/15 text-income" : "bg-expense/15 text-expense"
          )}
        >
          {item.category?.icon ? <span className="text-xl">{item.category.icon}</span> : <CalendarSync className="size-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{item.title}</h3>
          <p className="truncate text-sm text-muted-foreground">{details}</p>
        </div>
        {!isRunning && (
          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {t(`status.${status}`)}
          </span>
        )}
      </div>

      <div className={cn("space-y-1.5", !isRunning && "opacity-70")}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <MoneyText
            amount={item.amount}
            currencyCode={item.currencyCode}
            tone={isIncome ? "income" : "expense"}
            className="text-xl font-bold"
          />
          <small className="text-muted-foreground">{t(`interval.${item.interval}`)}</small>
        </div>
        <p
          className={cn(
            "flex items-center gap-1 text-xs text-muted-foreground",
            status === "OVERDUE" && "font-medium text-expense",
            status === "TODAY" && "font-medium text-foreground"
          )}
        >
          <CalendarClock className="size-3 shrink-0" />
          {status === "OVERDUE" && t("due.overdue", { date, count: -days })}
          {status === "TODAY" && t("due.today")}
          {status === "UPCOMING" && t("due.upcoming", { date, count: days })}
          {status === "PAUSED" && t("due.paused")}
          {status === "ENDED" && t("due.ended", { date })}
        </p>
        {status !== "ENDED" && item.endDate && (
          <p className="text-xs text-muted-foreground">{t("until", { date: formatDateOnly(item.endDate, locale) })}</p>
        )}
      </div>

      <div className="mt-auto flex flex-wrap gap-1 border-t border-border pt-3">
        {isRunning && (
          <>
            <Button size="sm" variant={status === "UPCOMING" ? "outline" : "default"} onClick={onRecord} disabled={disabled}>
              <Check className="size-3.5" />
              {t("record")}
            </Button>
            <Button size="sm" variant="ghost" onClick={onSkip} disabled={disabled}>
              <SkipForward className="size-3.5" />
              {t("skip")}
            </Button>
          </>
        )}
        {status === "PAUSED" && (
          <Button size="sm" onClick={() => onPauseChange(true)} disabled={disabled}>
            <Play className="size-3.5" />
            {t("resume")}
          </Button>
        )}
        <span className="ml-auto flex gap-1">
          {isRunning && (
            <Button size="icon-sm" variant="ghost" onClick={() => onPauseChange(false)} disabled={disabled} title={t("pause")}>
              <Pause className="size-3.5" />
              <span className="sr-only">{t("pause")}</span>
            </Button>
          )}
          <Button size="icon-sm" variant="ghost" onClick={onHistory} title={t("history.open")}>
            <History className="size-3.5" />
            <span className="sr-only">{t("history.open")}</span>
          </Button>
          <Button size="icon-sm" variant="ghost" onClick={onEdit} title={tc("actions.edit")}>
            <Pencil className="size-3.5" />
            <span className="sr-only">{tc("actions.edit")}</span>
          </Button>
          <Button size="icon-sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={onDelete} title={tc("actions.delete")}>
            <Trash2 className="size-3.5" />
            <span className="sr-only">{tc("actions.delete")}</span>
          </Button>
        </span>
      </div>
    </article>
  )
}
