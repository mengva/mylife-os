"use client"

import { ArrowRight, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { MoneyText } from "@/components/finance/money-text"
import { formatExchangeRate } from "@/lib/finance/exchange-rate"
import { formatDateOnly } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { COMMON_NS, NS, TRANSFERS_PAGE_SIZE } from "../accounts.constants"
import type { Transfer } from "../accounts.types"

interface Props {
  transfers: Transfer[]
  total: number
  page: number
  onPage: (page: number) => void
  onDelete: (transfer: Transfer) => void
}

export function TransferList({ transfers, total, page, onPage, onDelete }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const pages = Math.max(1, Math.ceil(total / TRANSFERS_PAGE_SIZE))

  const rateOf = (tr: Transfer) =>
    formatExchangeRate(
      { amount: tr.amount, currencyCode: tr.fromCurrencyCode },
      { amount: tr.toAmount, currencyCode: tr.toCurrencyCode },
      locale
    )

  return (
    <section className="rounded-2xl border border-border bg-card p-4 text-card-foreground">
      <h2 className="mb-3 font-semibold">{t("transfer.history")}</h2>
      {transfers.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{t("transfer.empty")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {transfers.map((tr) => (
            <li key={tr.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <span className="w-28 shrink-0 text-sm text-muted-foreground">{formatDateOnly(tr.transferredAt, locale)}</span>
              <span className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
                <span className="truncate font-medium">{tr.fromAccountName}</span>
                <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate font-medium">{tr.toAccountName}</span>
                {tr.note && <span className="truncate text-muted-foreground">· {tr.note}</span>}
              </span>
              <span className="text-right">
                <span className="flex items-center justify-end gap-1.5 font-semibold">
                  <MoneyText amount={tr.amount} currencyCode={tr.fromCurrencyCode} />
                  {tr.toAmount !== null && (
                    <>
                      <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                      <MoneyText amount={tr.toAmount} currencyCode={tr.toCurrencyCode} />
                    </>
                  )}
                </span>
                {tr.toAmount !== null && <small className="block text-xs text-muted-foreground">{rateOf(tr)}</small>}
              </span>
              <Button size="icon-sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => onDelete(tr)}>
                <Trash2 className="size-3.5" />
                <span className="sr-only">{tc("actions.delete")}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <div className="mt-3 flex items-center justify-end gap-2 text-sm">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            {tc("pagination.previous")}
          </Button>
          <span className="text-muted-foreground">{tc("pagination.page", { page, pages })}</span>
          <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>
            {tc("pagination.next")}
          </Button>
        </div>
      )}
    </section>
  )
}
