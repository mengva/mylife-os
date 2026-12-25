"use client"

import { Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Loading } from "@/components/common/loading"
import { MoneyText } from "@/components/finance/money-text"
import { formatDateOnly } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useSavingsGoalDetail } from "../hooks/use-savings"
import { COMMON_NS, NS } from "../savings.constants"

interface Props {
  savingsGoalId: string | null
  onOpenChange: (open: boolean) => void
  onDeleteContribution: (savingsContributionId: string) => Promise<unknown>
}

export function SavingsHistoryDialog({ savingsGoalId, onOpenChange, onDeleteContribution }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const { data, isLoading } = useSavingsGoalDetail(savingsGoalId)

  return (
    <Dialog open={savingsGoalId !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{data ? t("historyTitle", { name: data.title }) : t("history")}</DialogTitle>
        </DialogHeader>
        {isLoading || !data ? (
          <Loading />
        ) : data.contributions.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t("historyEmpty")}</p>
        ) : (
          <ul className="min-w-0 divide-y divide-border">
            {data.contributions.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2.5">
                <span className="w-28 shrink-0 text-sm text-muted-foreground">{formatDateOnly(c.contributedAt, locale)}</span>
                <span className="min-w-0 flex-1 truncate text-sm">
                  {c.accountName}
                  {c.accountCurrencyCode !== null && c.accountAmount !== null && c.accountCurrencyCode !== data.currencyCode && (
                    <span className="text-muted-foreground">
                      {" "}
                      (<MoneyText amount={c.accountAmount} currencyCode={c.accountCurrencyCode} />)
                    </span>
                  )}
                  {c.note && <span className={c.accountName ? "text-muted-foreground" : undefined}>{c.accountName ? ` · ${c.note}` : c.note}</span>}
                </span>
                <MoneyText amount={c.amount} currencyCode={data.currencyCode} tone={c.amount >= 0 ? "income" : "expense"} className="font-semibold" />
                <Button
                  size="icon-sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={() => onDeleteContribution(c.id).catch(() => undefined)}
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
