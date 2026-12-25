"use client"

import { Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Loading } from "@/components/common/loading"
import { MoneyText } from "@/components/finance/money-text"
import { formatDateOnly } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useDebtDetail } from "../hooks/use-debts"
import { COMMON_NS, NS } from "../debts.constants"

interface Props {
  debtId: string | null
  onOpenChange: (open: boolean) => void
  onDeletePayment: (debtPaymentId: string) => Promise<unknown>
}

export function DebtHistoryDialog({ debtId, onOpenChange, onDeletePayment }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const { data, isLoading } = useDebtDetail(debtId)

  return (
    <Dialog open={debtId !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{data ? t("historyTitle", { name: data.personName }) : t("history")}</DialogTitle>
        </DialogHeader>
        {data?.description && <p className="text-sm text-muted-foreground">{data.description}</p>}
        {isLoading || !data ? (
          <Loading />
        ) : data.payments.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t("historyEmpty")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.payments.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2.5">
                <span className="w-28 shrink-0 text-sm text-muted-foreground">{formatDateOnly(p.paidAt, locale)}</span>
                <span className="min-w-0 flex-1 truncate text-sm">
                  {p.accountName}
                  {p.accountCurrencyCode !== data.currencyCode && (
                    <span className="text-muted-foreground">
                      {" "}
                      (<MoneyText amount={p.accountAmount} currencyCode={p.accountCurrencyCode} />)
                    </span>
                  )}
                  {p.note && <span className="text-muted-foreground"> · {p.note}</span>}
                </span>
                <MoneyText amount={p.amount} currencyCode={data.currencyCode} className="font-semibold" />
                <Button
                  size="icon-sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={() => onDeletePayment(p.id).catch(() => undefined)}
                  title={tc("actions.delete")}
                >
                  <Trash2 className="size-3.5" />
                  <span className="sr-only">{tc("actions.delete")}</span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
