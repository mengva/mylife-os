"use client"

import { useEffect, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, ChevronDown, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { cn } from "@workspace/ui/lib/utils"
import {
  DEFAULT_CURRENCY_CODE,
  TRANSACTION_TYPES,
  getFinanceFieldValidation,
  getFinanceTransactionsValidation,
  type ZodValidationCreateTransaction,
} from "@workspace/shared/schema/finance"
import { FormField } from "@/components/common/form-field"
import { todayDateOnly } from "@/lib/dates/dates"
import { moneyInputProps, toOptionalAmount } from "@/lib/finance/money-input"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useAccountLabel, type FinanceAccount } from "@/features/finance/accounts"
import type { FinanceCategory } from "@/features/finance/categories"
import { COMMON_NS, NS } from "../transactions.constants"
import type { Transaction } from "../transactions.types"
import { ReceiptsField } from "./receipts-field"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  transaction: Transaction | null
  accounts: FinanceAccount[]
  categories: FinanceCategory[]
  /** `receipts`: chosen images, to attach once the transaction is saved. */
  onSave: (values: ZodValidationCreateTransaction, receipts: File[]) => Promise<unknown>
}

const toNullableNumber = (value: unknown) => (value === "" || value == null ? null : Number(value))
const toNullableString = (value: unknown) => (value === "" || value == null ? null : String(value))

export function TransactionFormDialog({ open, onOpenChange, transaction, accounts, categories, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const { accountLabel } = useAccountLabel()
  const [splitOpen, setSplitOpen] = useState(false)
  const [receipts, setReceipts] = useState<File[]>([])

  const form = useForm<ZodValidationCreateTransaction>({
    resolver: zodResolver(getFinanceTransactionsValidation(locale).zodValidationCreateTransaction),
  })
  const { register, handleSubmit, reset, getValues, setValue, setError, formState, control } = form
  const errors = formState.errors
  const type = useWatch({ control, name: "type" })
  const categoryId = useWatch({ control, name: "categoryId" })
  const accountId = useWatch({ control, name: "accountId" })

  /** Amounts are in the currency of the chosen account. */
  const currencyOf = (id: string | undefined) => accounts.find((a) => a.id === id)?.currencyCode ?? DEFAULT_CURRENCY_CODE
  const currencyCode = currencyOf(accountId)
  const amountInput = moneyInputProps(currencyCode)

  // A saved amount is not worth the same in another currency: it is entered again, or put back with the currency.
  const onAccountChange = (nextAccountId: string) => {
    const nextCurrency = currencyOf(nextAccountId)
    if (!transaction || nextCurrency === currencyCode) return
    const sameAsSaved = nextCurrency === transaction.currencyCode
    setValue("amount", sameAsSaved ? transaction.amount : (undefined as unknown as number))
    setValue("totalBillAmount", sameAsSaved ? transaction.totalBillAmount : null)
  }

  const activeAccounts = accounts.filter((a) => a.isActive || a.id === transaction?.accountId)
  const typeCategories = categories.filter(
    (c) => c.type === type && (c.isActive || c.id === transaction?.categoryId)
  )

  // The split section opens with the transaction it shows: set during render (React's "adjust
  // state when a prop changes" pattern); the form reset below stays an effect.
  const [syncedWith, setSyncedWith] = useState<{ open: boolean; transaction: Transaction | null } | null>(null)
  if (!syncedWith || syncedWith.open !== open || syncedWith.transaction !== transaction) {
    setSyncedWith({ open, transaction })
    setReceipts([])
    if (open) setSplitOpen(Boolean(transaction?.sharedWith || transaction?.totalBillAmount))
  }

  useEffect(() => {
    if (!open) return
    reset(
      transaction
        ? {
            type: transaction.type,
            amount: transaction.amount,
            accountId: transaction.accountId,
            categoryId: transaction.categoryId,
            transactionAt: transaction.transactionAt,
            note: transaction.note ?? "",
            sharedWith: transaction.sharedWith ?? "",
            totalBillAmount: transaction.totalBillAmount,
            isSettled: transaction.isSettled,
          }
        : {
            type: "EXPENSE",
            amount: undefined as unknown as number,
            accountId: "", // the default account, chosen below
            categoryId: null,
            transactionAt: todayDateOnly(),
            note: "",
            sharedWith: "",
            totalBillAmount: null,
            isSettled: true,
          }
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the dialog opens
  }, [open, transaction])

  // The accounts can arrive after the dialog opened. The browser then shows the first one as chosen
  // while the form has none: choose the default account, or put the chosen one back in the select.
  useEffect(() => {
    if (!open || accounts.length === 0) return
    const defaultAccount = accounts.find((a) => a.isDefault && a.isActive) ?? accounts.find((a) => a.isActive)
    setValue("accountId", getValues("accountId") || (defaultAccount?.id ?? ""))
  }, [open, transaction, accounts, getValues, setValue])

  // A category of the other type is not allowed: clear it when the type changes.
  useEffect(() => {
    if (categoryId && !categories.some((c) => c.id === categoryId && c.type === type)) setValue("categoryId", null)
  }, [type, categoryId, categories, setValue])

  const submit = handleSubmit(async (values) => {
    const { currencyAmountIssue } = getFinanceFieldValidation(locale)
    for (const name of ["amount", "totalBillAmount"] as const) {
      const issue = currencyAmountIssue(values[name] ?? 0, currencyOf(values.accountId))
      if (issue) return setError(name, { message: issue }, { shouldFocus: true })
    }
    try {
      await onSave(values, receipts)
      onOpenChange(false)
    } catch {
      // Error toast already shown.
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{transaction ? t("form.editTitle") : t("form.newTitle")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <div role="radiogroup" aria-label={tc("fields.type")} className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            {TRANSACTION_TYPES.map((value) => (
              <label
                key={value}
                className={cn(
                  "cursor-pointer rounded-lg py-2 text-center text-sm font-medium transition-colors",
                  type === value
                    ? value === "INCOME"
                      ? "bg-card text-income shadow-sm ring-1 ring-income/40"
                      : "bg-card text-expense shadow-sm ring-1 ring-expense/40"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <input type="radio" value={value} className="sr-only" {...register("type")} />
                {tc(`transactionType.${value}`)}
              </label>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="tx-amount" required label={`${tc("fields.amount")} (${currencyCode})`} error={errors.amount?.message}>
              <Input
                id="tx-amount"
                {...amountInput}
                min={amountInput.step}
                autoFocus
                className="text-lg font-semibold"
                aria-invalid={!!errors.amount}
                {...register("amount", { setValueAs: toOptionalAmount })}
              />
            </FormField>
            <FormField id="tx-date" required label={tc("fields.date")} error={errors.transactionAt?.message}>
              <Input id="tx-date" type="date" max={todayDateOnly()} {...register("transactionAt")} />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="tx-account" required label={tc("fields.account")} error={errors.accountId?.message}>
              <NativeSelect id="tx-account" className="w-full" {...register("accountId", { onChange: (e) => onAccountChange(e.target.value) })}>
                {activeAccounts.length === 0 && <NativeSelectOption value="">{t("form.noAccounts")}</NativeSelectOption>}
                {activeAccounts.map((a) => (
                  <NativeSelectOption key={a.id} value={a.id}>
                    {accountLabel(a)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="tx-category" label={tc("fields.category")} error={errors.categoryId?.message}>
              <NativeSelect id="tx-category" className="w-full" {...register("categoryId", { setValueAs: toNullableString })}>
                <NativeSelectOption value="">{tc("noCategory")}</NativeSelectOption>
                {typeCategories.map((c) => (
                  <NativeSelectOption key={c.id} value={c.id}>
                    {c.icon ? `${c.icon} ` : ""}
                    {c.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
          </div>

          <FormField id="tx-note" label={tc("fields.note")} error={errors.note?.message}>
            <Input id="tx-note" placeholder={tc("fields.notePlaceholder")} {...register("note")} />
          </FormField>

          <div className="rounded-xl border border-border">
            <button
              type="button"
              onClick={() => setSplitOpen((v) => !v)}
              aria-expanded={splitOpen}
              className="flex w-full items-center justify-between px-3 py-2.5 text-sm font-medium"
            >
              {t("form.splitTitle")}
              <ChevronDown className={cn("size-4 transition-transform", splitOpen && "rotate-180")} />
            </button>
            {splitOpen && (
              <div className="space-y-4 border-t border-border p-3">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="tx-shared" label={t("form.sharedWith")} error={errors.sharedWith?.message}>
                    <Input id="tx-shared" placeholder={t("form.sharedWithPlaceholder")} {...register("sharedWith")} />
                  </FormField>
                  <FormField id="tx-bill" label={`${t("form.totalBill")} (${currencyCode})`} error={errors.totalBillAmount?.message}>
                    <Input
                      id="tx-bill"
                      {...amountInput}
                      min={amountInput.step}
                      {...register("totalBillAmount", { setValueAs: toNullableNumber })}
                    />
                  </FormField>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4 accent-primary" {...register("isSettled")} />
                  {t("form.isSettled")}
                </label>
              </div>
            )}
          </div>

          <ReceiptsField transaction={transaction} files={receipts} onChange={setReceipts} disabled={formState.isSubmitting} />

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={formState.isSubmitting}>
              <X className="size-4" />
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" disabled={formState.isSubmitting || activeAccounts.length === 0}>
              <Check className="size-4" />
              {tc("actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
