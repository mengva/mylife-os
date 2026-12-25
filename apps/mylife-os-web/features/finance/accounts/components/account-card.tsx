"use client"

import { Archive, ArchiveRestore, Pencil, Star, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { MoneyText } from "@/components/finance/money-text"
import { ACCOUNT_TYPE_ICON, COMMON_NS, NS } from "../accounts.constants"
import type { FinanceAccount } from "../accounts.types"
import { useAccountLabel } from "../hooks/use-account-label"
import { AccountNumber } from "./account-number"

interface Props {
  account: FinanceAccount
  onEdit: () => void
  onSetDefault: () => void
  onToggleActive: () => void
  onDelete: () => void
}

export function AccountCard({ account, onEdit, onSetDefault, onToggleActive, onDelete }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const { channelLabel } = useAccountLabel()
  const Icon = ACCOUNT_TYPE_ICON[account.type]

  return (
    <article
      className={cn(
        "flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground",
        !account.isActive && "opacity-70"
      )}
    >
      <div className="flex items-start gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{account.name}</h3>
          <p className="truncate text-sm text-muted-foreground">
            {channelLabel(account) ?? tc(`accountType.${account.type}`)} · {account.currencyCode}
          </p>
          {account.accountNumber && <AccountNumber value={account.accountNumber} />}
        </div>
        <div className="flex flex-wrap justify-end gap-1">
          {account.isDefault && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{t("badge.default")}</span>
          )}
          {!account.isActive && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{t("badge.archived")}</span>
          )}
        </div>
      </div>

      <div>
        <small className="text-muted-foreground">{t("card.balance")}</small>
        <MoneyText
          amount={account.balance}
          currencyCode={account.currencyCode}
          className={cn("block text-2xl font-bold", account.balance < 0 && "text-expense")}
        />
        <small className="text-xs text-muted-foreground">
          {t("card.opening")}: <MoneyText amount={account.openingBalance} currencyCode={account.currencyCode} />
        </small>
      </div>

      {account.note && <p className="line-clamp-2 text-sm text-muted-foreground">{account.note}</p>}

      <div className="mt-auto flex flex-wrap gap-1 border-t border-border pt-3">
        <Button size="sm" variant="ghost" onClick={onEdit}>
          <Pencil className="size-3.5" />
          {tc("actions.edit")}
        </Button>
        {account.isActive && !account.isDefault && (
          <Button size="sm" variant="ghost" onClick={onSetDefault}>
            <Star className="size-3.5" />
            {t("card.setDefault")}
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={onToggleActive}>
          {account.isActive ? <Archive className="size-3.5" /> : <ArchiveRestore className="size-3.5" />}
          {account.isActive ? tc("actions.archive") : tc("actions.restore")}
        </Button>
        <Button size="sm" variant="ghost" className="ml-auto text-destructive hover:text-destructive" onClick={onDelete}>
          <Trash2 className="size-3.5" />
          <span className="sr-only">{tc("actions.delete")}</span>
        </Button>
      </div>
    </article>
  )
}
