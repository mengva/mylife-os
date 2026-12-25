"use client"

import { RotateCcw } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { TRANSACTION_TYPES } from "@workspace/shared/schema/finance"
import { useAccountLabel, type FinanceAccount } from "@/features/finance/accounts"
import type { FinanceCategory } from "@/features/finance/categories"
import { COMMON_NS, NS } from "../transactions.constants"
import type { TransactionFilters as Filters } from "../transactions.types"

interface Props {
  filters: Filters
  onChange: (patch: Partial<Filters>) => void
  onReset: () => void
  accounts: FinanceAccount[]
  categories: FinanceCategory[]
}

export function TransactionFilters({ filters, onChange, onReset, accounts, categories }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const { accountLabel } = useAccountLabel()
  const visibleCategories = categories.filter((c) => filters.type === "ALL" || c.type === filters.type)

  return (
    <div className="grid gap-3 rounded-2xl bg-card p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)_auto_auto_auto]">
      <Input
        type="search"
        value={filters.search}
        onChange={(e) => onChange({ search: e.target.value })}
        placeholder={t("filters.search")}
        aria-label={t("filters.search")}
      />
      <NativeSelect
        className="w-full"
        aria-label={tc("fields.type")}
        value={filters.type}
        onChange={(e) => onChange({ type: e.target.value as Filters["type"], categoryId: "" })}
      >
        <NativeSelectOption value="ALL">{t("filters.allTypes")}</NativeSelectOption>
        {TRANSACTION_TYPES.map((type) => (
          <NativeSelectOption key={type} value={type}>
            {tc(`transactionType.${type}`)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <NativeSelect
        className="w-full"
        aria-label={tc("fields.account")}
        value={filters.accountId}
        onChange={(e) => onChange({ accountId: e.target.value })}
      >
        <NativeSelectOption value="">{t("filters.allAccounts")}</NativeSelectOption>
        {accounts.map((a) => (
          <NativeSelectOption key={a.id} value={a.id}>
            {accountLabel(a)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <NativeSelect
        className="w-full"
        aria-label={tc("fields.category")}
        value={filters.categoryId}
        onChange={(e) => onChange({ categoryId: e.target.value })}
      >
        <NativeSelectOption value="">{t("filters.allCategories")}</NativeSelectOption>
        {visibleCategories.map((c) => (
          <NativeSelectOption key={c.id} value={c.id}>
            {c.icon ? `${c.icon} ` : ""}
            {c.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <Input
        type="date"
        aria-label={t("filters.from")}
        title={t("filters.from")}
        value={filters.from}
        onChange={(e) => onChange({ from: e.target.value })}
      />
      <Input
        type="date"
        aria-label={t("filters.to")}
        title={t("filters.to")}
        value={filters.to}
        onChange={(e) => onChange({ to: e.target.value })}
      />
      <Button variant="ghost" onClick={onReset} title={t("filters.reset")}>
        <RotateCcw className="size-4" />
        <span className="lg:sr-only">{t("filters.reset")}</span>
      </Button>
    </div>
  )
}
