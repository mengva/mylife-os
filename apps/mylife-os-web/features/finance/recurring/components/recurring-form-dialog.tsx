"use client"

import { useEffect, useEffectEvent } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { cn } from "@workspace/ui/lib/utils"
import {
  DEFAULT_CURRENCY_CODE,
  RECURRENCE_INTERVALS,
  TRANSACTION_TYPES,
  getFinanceRecurringValidation,
  type ZodValidationCreateRecurring,
  type ZodValidationCreateRecurringInput,
} from "@workspace/shared/schema/finance"
import { CurrencyOptions } from "@/components/finance/currency-options"
import { FormField } from "@/components/common/form-field"
import { timezoneOffset, todayDateOnly } from "@/lib/dates/dates"
import { moneyInputProps, toOptionalAmount } from "@/lib/finance/money-input"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useAccountLabel, useDefaultCurrency, type FinanceAccount } from "@/features/finance/accounts"
import type { FinanceCategory } from "@/features/finance/categories"
import { COMMON_NS, NS } from "../recurring.constants"
import type { RecurringItem } from "../recurring.types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: RecurringItem | null
  accounts: FinanceAccount[]
  categories: FinanceCategory[]
  onSave: (values: ZodValidationCreateRecurring) => Promise<unknown>
}

const toNullableString = (value: unknown) => (value === "" || value == null ? null : String(value))

export function RecurringFormDialog({ open, onOpenChange, item, accounts, categories, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const { accountLabel } = useAccountLabel()

  const form = useForm<ZodValidationCreateRecurringInput, unknown, ZodValidationCreateRecurring>({
    resolver: zodResolver(getFinanceRecurringValidation(locale).zodValidationCreateRecurring),
  })
  const { register, handleSubmit, reset, resetField, setValue, formState, control } = form
  const errors = formState.errors
  const defaultCurrency = useDefaultCurrency()
  const [type, categoryId, accountId, currencyCode = DEFAULT_CURRENCY_CODE, startDate] = useWatch({
    control,
    name: ["type", "categoryId", "accountId", "currencyCode", "startDate"],
  })
  const amountInput = moneyInputProps(currencyCode)

  // An account or category archived since stays in its list, so the link is not lost on save.
  const accountOptions = accounts.filter((a) => a.isActive || a.id === item?.account?.id)
  const categoryOptions = categories.filter((c) => c.type === type && (c.isActive || c.id === item?.category?.id))
  const accountCurrency = accounts.find((a) => a.id === accountId)?.currencyCode
  const accountHint =
    accountCurrency && accountCurrency !== currencyCode ? t("form.otherCurrency", { currency: accountCurrency }) : t("form.accountHint")

  const fillForm = useEffectEvent(() => {
    reset({
      title: item?.title ?? "",
      type: item?.type ?? "EXPENSE",
      amount: item?.amount ?? (undefined as unknown as number),
      currencyCode: (item?.currencyCode ?? defaultCurrency) as ZodValidationCreateRecurringInput["currencyCode"],
      categoryId: item?.category?.id ?? null,
      accountId: item?.account?.id ?? null,
      interval: item?.interval ?? "MONTHLY",
      startDate: item?.startDate ?? todayDateOnly(),
      endDate: item?.endDate ?? "",
      // The server finds the first due date from the user's own today.
      timezoneOffset: timezoneOffset(),
    })
  })
  useEffect(() => {
    if (open) fillForm()
  }, [open, item])

  // The preferences arrived after the dialog opened: change only the currency, and only if untouched.
  const applyDefaultCurrency = useEffectEvent(() => {
    if (open && !item && !formState.dirtyFields.currencyCode) {
      resetField("currencyCode", { defaultValue: defaultCurrency as ZodValidationCreateRecurringInput["currencyCode"] })
    }
  })
  useEffect(() => {
    applyDefaultCurrency()
  }, [defaultCurrency])

  // A saved amount is not worth the same in another currency: it is entered again, or put back with the currency.
  const onCurrencyChange = (next: string) => {
    if (item) setValue("amount", next === item.currencyCode ? item.amount : (undefined as unknown as number))
  }

  // A category of the other type is not allowed: clear it when the type changes.
  useEffect(() => {
    if (categoryId && categories.some((c) => c.id === categoryId && c.type !== type)) setValue("categoryId", null)
  }, [type, categoryId, categories, setValue])

  const submit = handleSubmit(async (values) => {
    try {
      await onSave(values)
      onOpenChange(false)
    } catch {
      // Error toast already shown.
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? t("form.editTitle") : t("form.newTitle")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div role="radiogroup" aria-label={tc("fields.type")} className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            {TRANSACTION_TYPES.map((value) => (
              <label
                key={value}
                className={cn(
                  "cursor-pointer rounded-lg py-2 text-center text-sm font-medium transition-colors",
                  "focus-within:ring-2 focus-within:ring-ring",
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

          <FormField id="rc-title" required label={t("form.title")} error={errors.title?.message}>
            <Input id="rc-title" placeholder={t("form.titlePlaceholder")} aria-invalid={!!errors.title} {...register("title")} />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="rc-currency" required label={tc("fields.currency")} error={errors.currencyCode?.message}>
              <NativeSelect
                id="rc-currency"
                className="w-full"
                aria-invalid={!!errors.currencyCode}
                {...register("currencyCode", { onChange: (e) => onCurrencyChange(e.target.value) })}
              >
                <CurrencyOptions saved={item?.currencyCode} />
              </NativeSelect>
            </FormField>
            <FormField id="rc-amount" required label={`${tc("fields.amount")} (${currencyCode})`} error={errors.amount?.message}>
              <Input
                id="rc-amount"
                {...amountInput}
                min={amountInput.step}
                aria-invalid={!!errors.amount}
                {...register("amount", { setValueAs: toOptionalAmount })}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="rc-interval" required label={t("form.interval")} error={errors.interval?.message}>
              <NativeSelect id="rc-interval" className="w-full" {...register("interval")}>
                {RECURRENCE_INTERVALS.map((value) => (
                  <NativeSelectOption key={value} value={value}>
                    {t(`interval.${value}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="rc-start" required label={t("form.startDate")} error={errors.startDate?.message}>
              <Input id="rc-start" type="date" aria-invalid={!!errors.startDate} {...register("startDate")} />
            </FormField>
            <FormField id="rc-end" label={t("form.endDate")} error={errors.endDate?.message}>
              <Input id="rc-end" type="date" min={startDate} aria-invalid={!!errors.endDate} {...register("endDate")} />
            </FormField>
          </div>
          <p className="text-xs text-muted-foreground">{item ? t("form.editHint") : t("form.startHint")}</p>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="rc-account" label={t("form.account")} hint={accountHint} error={errors.accountId?.message}>
              <NativeSelect id="rc-account" className="w-full" {...register("accountId", { setValueAs: toNullableString })}>
                <NativeSelectOption value="">{t("form.chooseLater")}</NativeSelectOption>
                {accountOptions.map((a) => (
                  <NativeSelectOption key={a.id} value={a.id}>
                    {accountLabel(a)} · {a.currencyCode}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="rc-category" label={tc("fields.category")} error={errors.categoryId?.message}>
              <NativeSelect id="rc-category" className="w-full" {...register("categoryId", { setValueAs: toNullableString })}>
                <NativeSelectOption value="">{tc("noCategory")}</NativeSelectOption>
                {categoryOptions.map((c) => (
                  <NativeSelectOption key={c.id} value={c.id}>
                    {c.icon ? `${c.icon} ` : ""}
                    {c.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={formState.isSubmitting}>
              <X className="size-4" />
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" disabled={formState.isSubmitting}>
              <Check className="size-4" />
              {tc("actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
