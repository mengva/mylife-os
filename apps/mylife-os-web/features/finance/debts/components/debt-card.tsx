"use client"

import { CalendarClock, HandCoins, History, Pencil, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { MoneyText } from "@/components/finance/money-text"
import { formatDateOnly } from "@/lib/dates/dates"
import { useNewestLink } from "@/lib/media/use-expiring-link"
import { COMMON_NS, DEBT_STATUS_CLASS, NS } from "../debts.constants"
import type { Debt } from "../debts.types"

interface Props {
  debt: Debt
  onPay: () => void
  onHistory: () => void
  onEdit: () => void
  onDelete: () => void
  /** The link of the contact's photo no longer works. */
  onPhotoExpired: () => void
}

export function DebtCard({ debt, onPay, onHistory, onEdit, onDelete, onPhotoExpired }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const photo = useNewestLink(debt.contact?.avatarUrl ?? null, onPhotoExpired)
  const iOwe = debt.direction === "MONEY_I_OWE"
  const paidPercent = debt.principalAmount > 0 ? Math.min(100, Math.round((debt.paidAmount / debt.principalAmount) * 100)) : 0

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground">
      <div className="flex items-start gap-3">
        {photo.url ? (
          // The contact's photo, already sized by storage.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo.url} alt="" loading="lazy" onError={photo.onError} className="size-11 shrink-0 rounded-xl bg-muted object-cover" />
        ) : (
          <div
            className={cn(
              "grid size-11 shrink-0 place-items-center rounded-xl text-base font-bold",
              iOwe ? "bg-expense/15 text-expense" : "bg-income/15 text-income"
            )}
          >
            {debt.personName.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{debt.personName}</h3>
          <p className="truncate text-sm text-muted-foreground">{debt.title || tc(`debtDirection.${debt.direction}`)}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", DEBT_STATUS_CLASS[debt.status])}>
            {tc(`debtStatus.${debt.status}`)}
          </span>
          <span className={cn("text-xs font-medium", iOwe ? "text-expense" : "text-income")}>
            {tc(`debtDirection.${debt.direction}`)}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <MoneyText amount={debt.remainingAmount} currencyCode={debt.currencyCode} className="text-xl font-bold" />
          <small className="text-muted-foreground">
            {t("of")} <MoneyText amount={debt.principalAmount} currencyCode={debt.currencyCode} />
          </small>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div className={cn("h-full rounded-full", iOwe ? "bg-expense" : "bg-income")} style={{ width: `${paidPercent}%` }} />
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
          <span>
            {t("paid")}: <MoneyText amount={debt.paidAmount} currencyCode={debt.currencyCode} /> · {t("payments", { count: debt.paymentCount })}
          </span>
          {debt.dueDate && (
            <span className={cn("inline-flex items-center gap-1", debt.isOverdue && "font-medium text-expense")}>
              <CalendarClock className="size-3" />
              {debt.isOverdue ? t("overdue") : t("due")} {formatDateOnly(debt.dueDate)}
            </span>
          )}
        </div>
      </div>

      <div className="mt-auto flex flex-wrap gap-1 border-t border-border pt-3">
        {debt.status === "ACTIVE" && (
          <Button size="sm" onClick={onPay}>
            <HandCoins className="size-3.5" />
            {iOwe ? t("recordPayment") : t("recordReceived")}
          </Button>
        )}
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
