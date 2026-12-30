"use client"

import { useEffect } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowRightLeft, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import {
  DEFAULT_CURRENCY_CODE,
  getAccountsValidation,
  getFinanceAccountsValidation,
  getFinanceFieldValidation,
  type ZodValidationCreateTransfer,
} from "@workspace/shared/schema/finance"
import { FormField } from "@/components/common/form-field"
import { formatExchangeRate } from "@/lib/finance/exchange-rate"
import { formatMoney } from "@/lib/finance/finance-format"
import { todayDateOnly } from "@/lib/dates/dates"
import { moneyInputProps, toOptionalAmount } from "@/lib/finance/money-input"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { COMMON_NS, NS } from "../accounts.constants"
import type { FinanceAccount } from "../accounts.types"
import { useAccountLabel } from "../hooks/use-account-label"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  accounts: FinanceAccount[]
  onSave: (values: ZodValidationCreateTransfer) => Promise<unknown>
}

export function TransferFormDialog({ open, onOpenChange, accounts, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const { accountLabel } = useAccountLabel()
  const active = accounts.filter((a) => a.isActive)

  const form = useForm<ZodValidationCreateTransfer>({
    resolver: zodResolver(getFinanceAccountsValidation(locale).zodValidationCreateTransfer),
  })
  const { register, handleSubmit, reset, setError, formState, control } = form
  const errors = formState.errors

  /** Each amount is in the currency of its account; the amount received is asked only when they differ. */
  const currencyOf = (id: string | undefined) => accounts.find((a) => a.id === id)?.currencyCode ?? DEFAULT_CURRENCY_CODE
  const [fromAccountId, toAccountId, amount, toAmount] = useWatch({ control, name: ["fromAccountId", "toAccountId", "amount", "toAmount"] })
  const currencyCode = currencyOf(fromAccountId)
  const toCurrencyCode = currencyOf(toAccountId)
  const isExchange = currencyCode !== toCurrencyCode
  const amountInput = moneyInputProps(currencyCode)
  const receivedInput = moneyInputProps(toCurrencyCode)
  const rate = formatExchangeRate({ amount, currencyCode }, { amount: toAmount, currencyCode: toCurrencyCode }, locale)

  useEffect(() => {
    if (!open) return
    reset({
      fromAccountId: active[0]?.id ?? "",
      toAccountId: active[1]?.id ?? "",
      amount: undefined as unknown as number,
      note: "",
      transferredAt: todayDateOnly(),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the dialog opens
  }, [open])

  const submit = handleSubmit(async (values) => {
    const { currencyAmountIssue } = getFinanceFieldValidation(locale)
    const issue = currencyAmountIssue(values.amount, currencyCode)
    if (issue) return setError("amount", { message: issue }, { shouldFocus: true })
    if (isExchange) {
      const receivedIssue =
        values.toAmount === undefined
          ? getAccountsValidation(locale).receivedAmountRequiredMessage
          : currencyAmountIssue(values.toAmount, toCurrencyCode)
      if (receivedIssue) return setError("toAmount", { message: receivedIssue }, { shouldFocus: true })
    }
    try {
      await onSave({ ...values, toAmount: isExchange ? values.toAmount : undefined })
      onOpenChange(false)
    } catch {
      // Error toast already shown.
    }
  })

  const accountOptions = active.map((a) => (
    <NativeSelectOption key={a.id} value={a.id}>
      {accountLabel(a)} · {formatMoney(a.balance, locale, a.currencyCode)}
    </NativeSelectOption>
  ))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("transfer.title")}</DialogTitle>
        </DialogHeader>

        {active.length < 2 ? (
          <p className="text-sm text-muted-foreground">{t("transfer.needTwoAccounts")}</p>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="tr-from" required label={t("transfer.from")} error={errors.fromAccountId?.message}>
                <NativeSelect id="tr-from" className="w-full" {...register("fromAccountId")}>
                  {accountOptions}
                </NativeSelect>
              </FormField>
              <FormField id="tr-to" required label={t("transfer.to")} error={errors.toAccountId?.message}>
                <NativeSelect id="tr-to" className="w-full" {...register("toAccountId")}>
                  {accountOptions}
                </NativeSelect>
              </FormField>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="tr-amount"
                required
                label={`${isExchange ? t("transfer.sent") : tc("fields.amount")} (${currencyCode})`}
                error={errors.amount?.message}
              >
                <Input
                  id="tr-amount"
                  {...amountInput}
                  min={amountInput.step}
                  aria-invalid={!!errors.amount}
                  {...register("amount", { setValueAs: toOptionalAmount })}
                />
              </FormField>
              {isExchange && (
                <FormField
                  id="tr-received"
                  required
                  label={`${t("transfer.received")} (${toCurrencyCode})`}
                  hint={rate ? tc("fields.rate", { rate }) : t("transfer.receivedHint")}
                  error={errors.toAmount?.message}
                >
                  <Input
                    id="tr-received"
                    {...receivedInput}
                    min={receivedInput.step}
                    aria-invalid={!!errors.toAmount}
                    {...register("toAmount", { setValueAs: toOptionalAmount, shouldUnregister: true })}
                  />
                </FormField>
              )}
              <FormField id="tr-date" required label={tc("fields.date")} error={errors.transferredAt?.message}>
                <Input id="tr-date" type="date" max={todayDateOnly()} {...register("transferredAt")} />
              </FormField>
            </div>
            <FormField id="tr-note" label={tc("fields.note")} error={errors.note?.message}>
              <Input id="tr-note" placeholder={tc("fields.notePlaceholder")} {...register("note")} />
            </FormField>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={formState.isSubmitting}>
                <X className="size-4" />
                {tc("actions.cancel")}
              </Button>
              <Button type="submit" disabled={formState.isSubmitting}>
                <ArrowRightLeft className="size-4" />
                {t("transfer.submit")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
