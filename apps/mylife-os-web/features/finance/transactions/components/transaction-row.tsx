"use client"

import { Link2, Paperclip, PiggyBank, Trash2, Users } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { categoryColorClass } from "@/components/finance/category-color"
import { MoneyText } from "@/components/finance/money-text"
import { COMMON_NS, NS } from "../transactions.constants"
import type { Transaction } from "../transactions.types"

interface Props {
  transaction: Transaction
  onOpen?: () => void
  onDelete?: () => void
  onReceipts?: () => void
}

export function TransactionRow({ transaction: tx, onOpen, onDelete, onReceipts }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const color = categoryColorClass(tx.categoryColor ?? (tx.type === "INCOME" ? "income" : "expense"))
  // Rows created by another page: they are changed there, not here.
  const source = tx.isDebtPayment
    ? { icon: Link2, title: t("debtPayment"), locked: t("debtPaymentLocked") }
    : tx.isSavingsContribution
      ? { icon: PiggyBank, title: tx.type === "INCOME" ? t("savingsWithdrawal") : t("savingsDeposit"), locked: t("savingsLocked") }
      : null
  // An editable row without receipts gets them in its form; the others have no form here.
  const showReceipts = onReceipts && (tx.attachmentCount > 0 || source !== null)
  const title = tx.categoryName ?? source?.title ?? tc("noCategory")

  return (
    <li className="flex items-center gap-3 py-2.5">
      <button
        type="button"
        onClick={onOpen}
        disabled={!onOpen}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default"
      >
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl text-lg", color.soft)}>
          {tx.categoryIcon || (source ? <source.icon className="size-4" /> : tx.type === "INCOME" ? "＋" : "－")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{title}</span>
          <span className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            {tx.accountName}
            {tx.note && <span className="truncate">· {tx.note}</span>}
            {tx.sharedWith && (
              <span className="inline-flex items-center gap-0.5">
                · <Users className="size-3" /> {tx.sharedWith}
                {!tx.isSettled && <span className="text-expense">({t("unsettled")})</span>}
              </span>
            )}
          </span>
        </span>
        <MoneyText
          amount={tx.amount}
          currencyCode={tx.currencyCode}
          tone={tx.type === "INCOME" ? "income" : "expense"}
          className="shrink-0 font-semibold"
        />
      </button>
      {showReceipts && (
        <Button
          size="sm"
          variant="ghost"
          className="shrink-0 gap-0.5 px-1.5 text-muted-foreground"
          onClick={onReceipts}
          title={tx.attachmentCount > 0 ? t("receipts.view", { number: tx.attachmentCount }) : t("receipts.attach")}
        >
          <Paperclip className="size-3.5" aria-hidden="true" />
          {tx.attachmentCount > 0 && <span aria-hidden="true">{tx.attachmentCount}</span>}
          <span className="sr-only">
            {tx.attachmentCount > 0 ? t("receipts.view", { number: tx.attachmentCount }) : t("receipts.attach")}
          </span>
        </Button>
      )}
      {onDelete && (
        <Button
          size="icon-sm"
          variant="ghost"
          className="shrink-0 text-destructive hover:text-destructive"
          onClick={onDelete}
          disabled={source !== null}
          title={source?.locked ?? tc("actions.delete")}
        >
          <Trash2 className="size-3.5" />
          <span className="sr-only">{tc("actions.delete")}</span>
        </Button>
      )}
    </li>
  )
}
