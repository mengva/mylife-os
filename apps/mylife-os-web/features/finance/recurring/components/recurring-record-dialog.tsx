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
import {
  DEFAULT_CURRENCY_CODE,
  getFinanceFieldValidation,
  getFinanceRecurringValidation,
  getRecurringValidation,
  type ZodValidationRecordRecurring,
} from "@workspace/shared/schema/finance"
import { FormField } from "@/components/common/form-field"
import { formatExchangeRate } from "@/lib/finance/exchange-rate"
import { formatDateOnly, todayDateOnly } from "@/lib/dates/dates"
import { moneyInputProps, toOptionalAmount } from "@/lib/finance/money-input"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useAccountLabel, type FinanceAccount } from "@/features/finance/accounts"
import { COMMON_NS, NS } from "../recurring.constants"
import type { RecordTarget } from "../recurring.types"

interface Props {
  target: RecordTarget | null
  accounts: FinanceAccount[]
  onOpenChange: (open: boolean) => void
  onSave: (values: ZodValidationRecordRecurring) => Promise<unknown>
}

/** Records one due date as a transaction: the next one, or an old one from the history. */
export function RecurringRecordDialog({ target, accounts, onOpenChange, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const { accountLabel } = useAccountLabel()
  const active = accounts.filter((a) => a.isActive)
  const item = target?.item ?? null

  const form = useForm<ZodValidationRecordRecurring>({
    resolver: zodResolver(getFinanceRecurringValidation(locale).zodValidationRecordRecurring),
  })
  const { register, handleSubmit, reset, setError, formState, control } = form
  const errors = formState.errors

  // The amount is in the currency of the item; the account's own amount is asked only when they differ.
  const [accountId, amount, accountAmount] = useWatch({ control, name: ["accountId", "amount", "accountAmount"] })
  const currencyCode = item?.currencyCode ?? DEFAULT_CURRENCY_CODE
  const accountCurrencyCode = accounts.find((a) => a.id === accountId)?.currencyCode ?? currencyCode
  const isExchange = accountCurrencyCode !== currencyCode
  const amountInput = moneyInputProps(currencyCode)
  const accountAmountInput = moneyInputProps(accountCurrencyCode)
  const rate = formatExchangeRate(
    { amount: amount ?? 0, currencyCode },
    { amount: accountAmount, currencyCode: accountCurrencyCode },
    locale
  )

  const fillForm = useEffectEvent(() => {
    if (!target) return
    // The usual account of the item, else one in its currency: that needs only one amount.
    const usual = active.find((a) => a.id === target.item.account?.id)
    const sameCurrency = active.filter((a) => a.currencyCode === target.item.currencyCode)
    const candidates = sameCurrency.length > 0 ? sameCurrency : active
    const account = usual ?? candidates.find((a) => a.isDefault) ?? candidates[0]
    const today = todayDateOnly()
    reset({
      recurringExpenseId: target.item.id,
      dueDate: target.dueDate,
      accountId: account?.id,
      amount: target.item.amount,
      transactionAt: target.dueDate < today ? target.dueDate : today,
      note: "",
    })
  })
  const hasAccounts = active.length > 0
  useEffect(() => {
    if (target) fillForm()
  }, [target, hasAccounts])

  const submit = handleSubmit(async (values) => {
    const { currencyAmountIssue } = getFinanceFieldValidation(locale)
    const issue = values.amount === undefined ? null : currencyAmountIssue(values.amount, currencyCode)
    if (issue) return setError("amount", { message: issue }, { shouldFocus: true })
    if (isExchange) {
      const accountIssue =
        values.accountAmount === undefined
          ? getRecurringValidation(locale).recurringAccountAmountRequiredMessage
          : currencyAmountIssue(values.accountAmount, accountCurrencyCode)
      if (accountIssue) return setError("accountAmount", { message: accountIssue }, { shouldFocus: true })
    }
    try {
      await onSave({ ...values, accountAmount: isExchange ? values.accountAmount : undefined })
      onOpenChange(false)
    } catch {
      // Error toast already shown (for example: this date was already recorded).
    }
  })

  const isExpense = item?.type === "EXPENSE"

  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isExpense ? t("recordDialog.expenseTitle") : t("recordDialog.incomeTitle")}</DialogTitle>
        </DialogHeader>
        {target && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{target.item.title}</span> ·{" "}
            {t("recordDialog.dueDate", { date: formatDateOnly(target.dueDate) })}
          </p>
        )}
        {!hasAccounts ? (
          <p className="text-sm text-muted-foreground">{t("recordDialog.noAccounts")}</p>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <FormField
              id="rr-account"
              required
              label={isExpense ? t("recordDialog.fromAccount") : t("recordDialog.toAccount")}
              error={errors.accountId?.message}
            >
              <NativeSelect id="rr-account" className="w-full" {...register("accountId")}>
                {active.map((a) => (
                  <NativeSelectOption key={a.id} value={a.id}>
                    {accountLabel(a)} · {a.currencyCode}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="rr-amount"
                required
                label={`${tc("fields.amount")} (${currencyCode})`}
                hint={t("recordDialog.amountHint")}
                error={errors.amount?.message}
              >
                {/* Not `toOptionalAmount`: a missing amount means "the saved one" here, so an empty field would be recorded. */}
                <Input
                  id="rr-amount"
                  {...amountInput}
                  min={amountInput.step}
                  aria-invalid={!!errors.amount}
                  {...register("amount", { valueAsNumber: true })}
                />
              </FormField>
              {isExchange && (
                <FormField
                  id="rr-account-amount"
                  required
                  label={`${isExpense ? t("recordDialog.takenAmount") : t("recordDialog.addedAmount")} (${accountCurrencyCode})`}
                  hint={rate ? tc("fields.rate", { rate }) : undefined}
                  error={errors.accountAmount?.message}
                >
                  <Input
                    id="rr-account-amount"
                    {...accountAmountInput}
                    min={accountAmountInput.step}
                    aria-invalid={!!errors.accountAmount}
                    {...register("accountAmount", { setValueAs: toOptionalAmount, shouldUnregister: true })}
                  />
                </FormField>
              )}
              <FormField
                id="rr-date"
                required
                label={isExpense ? t("recordDialog.paidOn") : t("recordDialog.receivedOn")}
                error={errors.transactionAt?.message}
              >
                <Input id="rr-date" type="date" max={todayDateOnly()} aria-invalid={!!errors.transactionAt} {...register("transactionAt")} />
              </FormField>
            </div>
            <FormField id="rr-note" label={tc("fields.note")} error={errors.note?.message}>
              <Input id="rr-note" placeholder={item?.title} {...register("note")} />
            </FormField>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={formState.isSubmitting}>
                <X className="size-4" />
                {tc("actions.cancel")}
              </Button>
              <Button type="submit" disabled={formState.isSubmitting}>
                <Check className="size-4" />
                {t("record")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
