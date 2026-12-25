"use client"

import { Link2, Trash2, Users } from "lucide-react"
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
}

export function TransactionRow({ transaction: tx, onOpen, onDelete }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const color = categoryColorClass(tx.categoryColor ?? (tx.type === "INCOME" ? "income" : "expense"))
  const title = tx.categoryName ?? (tx.isDebtPayment ? t("debtPayment") : tc("noCategory"))

  return (
    <li className="flex items-center gap-3 py-2.5">
      <button
        type="button"
        onClick={onOpen}
        disabled={!onOpen}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default"
      >
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl text-lg", color.soft)}>
          {tx.categoryIcon || (tx.isDebtPayment ? <Link2 className="size-4" /> : tx.type === "INCOME" ? "＋" : "－")}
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
      {onDelete && (
        <Button
          size="icon-sm"
          variant="ghost"
          className="shrink-0 text-destructive hover:text-destructive"
          onClick={onDelete}
          disabled={tx.isDebtPayment}
          title={tx.isDebtPayment ? t("debtPaymentLocked") : tc("actions.delete")}
        >
          <Trash2 className="size-3.5" />
          <span className="sr-only">{tc("actions.delete")}</span>
        </Button>
      )}
    </li>
  )
}
