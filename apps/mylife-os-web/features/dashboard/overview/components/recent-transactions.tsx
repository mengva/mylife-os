"use client"

import { ArrowDownLeft, ArrowUpRight } from "lucide-react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { categoryColorClass } from "@/components/finance/category-color"
import { formatDateOnly } from "@/lib/dates/dates"
import { formatMoney } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../overview.constants"
import type { DashboardTransaction } from "../overview.types"
import { DashboardEmpty, DashboardPanel, DashboardPanelTitle } from "./dashboard-panel"

/** Latest transactions in the period. */
export function RecentTransactions({ transactions }: { transactions: DashboardTransaction[] }) {
  const { t } = useT(NS)
  const locale = useAppLocale()

  return (
    <DashboardPanel>
      <DashboardPanelTitle href="/finance/transactions">{t("transactions.title")}</DashboardPanelTitle>
      {transactions.length === 0 ? (
        <DashboardEmpty>{t("transactions.empty")}</DashboardEmpty>
      ) : (
        <div className="divide-y divide-border">
          {transactions.map((tx) => {
            const positive = tx.type === "INCOME"
            const category = tx.categoryName ?? t("transactions.uncategorized")
            const Icon = positive ? ArrowUpRight : ArrowDownLeft
            return (
              <div key={tx.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-xl",
                    tx.categoryColor ? categoryColorClass(tx.categoryColor).soft : "bg-brand-soft text-brand",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1 text-sm font-medium">
                  <span className="block truncate">{tx.note?.trim() || category}</span>
                  <small className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">
                    {category} · {tx.accountName} · {formatDateOnly(tx.date)}
                  </small>
                </div>
                <b className={cn("shrink-0", positive ? "text-income" : "text-ink")}>
                  {positive ? "+" : "−"}
                  {formatMoney(tx.amount, locale, tx.currencyCode)}
                </b>
              </div>
            )
          })}
        </div>
      )}
    </DashboardPanel>
  )
}
