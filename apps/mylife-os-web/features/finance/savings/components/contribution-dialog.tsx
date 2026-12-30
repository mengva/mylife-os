"use client"

import { useEffect } from "react"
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
  getFinanceSavingsValidation,
  getSavingsValidation,
  type ZodValidationAddSavingsContribution,
} from "@workspace/shared/schema/finance"
import { FormField } from "@/components/common/form-field"
import { MoneyText } from "@/components/finance/money-text"
import { formatExchangeRate } from "@/lib/finance/exchange-rate"
import { todayDateOnly } from "@/lib/dates/dates"
import { moneyInputProps, toOptionalAmount } from "@/lib/finance/money-input"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useAccountLabel, type FinanceAccount } from "@/features/finance/accounts"
import { COMMON_NS, NS } from "../savings.constants"
import type { ContributionMode, SavingsGoal } from "../savings.types"
import { contributionAccount } from "../savings.utils"

interface Props {
  goal: SavingsGoal | null
  mode: ContributionMode
  accounts: FinanceAccount[]
  onOpenChange: (open: boolean) => void
  onSave: (values: ZodValidationAddSavingsContribution) => Promise<unknown>
}

export function ContributionDialog({ goal, mode, accounts, onOpenChange, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const { accountLabel } = useAccountLabel()
  const active = accounts.filter((a) => a.isActive)
  const isWithdrawal = mode === "WITHDRAW"

  // The user types a positive amount; a withdrawal is sent as a negative contribution.
  const form = useForm<ZodValidationAddSavingsContribution>({
    resolver: zodResolver(getFinanceSavingsValidation(locale).zodValidationAddSavingsContribution),
  })
  const { register, handleSubmit, reset, setError, formState, control } = form
  const errors = formState.errors
  const currencyCode = goal?.currencyCode ?? DEFAULT_CURRENCY_CODE
  const amountInput = moneyInputProps(currencyCode)

  // The amount is in the currency of the goal; the account's own amount is asked only when they differ.
  const [accountId, amount, accountAmount] = useWatch({ control, name: ["accountId", "amount", "accountAmount"] })
  const accountCurrencyCode = active.find((a) => a.id === accountId)?.currencyCode ?? currencyCode
  const isExchange = accountCurrencyCode !== currencyCode
  const accountAmountInput = moneyInputProps(accountCurrencyCode)
  const rate = formatExchangeRate({ amount, currencyCode }, { amount: accountAmount, currencyCode: accountCurrencyCode }, locale)

  useEffect(() => {
    if (!goal) return
    reset({
      savingsGoalId: goal.id,
      accountId: contributionAccount(accounts, goal.currencyCode)?.id ?? "",
      amount: undefined as unknown as number,
      note: "",
      contributedAt: todayDateOnly(),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the dialog opens, not when the accounts reload
  }, [goal, mode, reset])

  const submit = handleSubmit(async (values) => {
    const { currencyAmountIssue } = getFinanceFieldValidation(locale)
    const issue = currencyAmountIssue(values.amount, currencyCode)
    if (issue) return setError("amount", { message: issue }, { shouldFocus: true })
    if (isExchange) {
      const accountIssue =
        values.accountAmount === undefined
          ? getSavingsValidation(locale).accountAmountRequiredMessage
          : currencyAmountIssue(values.accountAmount, accountCurrencyCode)
      if (accountIssue) return setError("accountAmount", { message: accountIssue }, { shouldFocus: true })
    }
    const moved = Math.abs(values.amount)
    try {
      await onSave({ ...values, amount: isWithdrawal ? -moved : moved, accountAmount: isExchange ? values.accountAmount : undefined })
      onOpenChange(false)
    } catch {
      // Error toast already shown.
    }
  })

  return (
    <Dialog open={goal !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isWithdrawal ? t("contribution.withdrawTitle") : t("contribution.depositTitle")}</DialogTitle>
        </DialogHeader>
        {goal && (
          <p className="text-sm text-muted-foreground">
            {goal.title} · {t("contribution.saved")}:{" "}
            <MoneyText amount={goal.savedAmount} currencyCode={currencyCode} className="font-medium text-foreground" />
          </p>
        )}
        <form onSubmit={submit} className="space-y-4" noValidate>
          {active.length > 0 && (
            <FormField
              id="sc-account"
              label={isWithdrawal ? t("contribution.toAccount") : t("contribution.fromAccount")}
              error={errors.accountId?.message}
              hint={
                !accountId
                  ? t("contribution.noAccountHint")
                  : isWithdrawal
                    ? t("contribution.incomeHint")
                    : t("contribution.expenseHint")
              }
            >
              <NativeSelect
                id="sc-account"
                className="w-full"
                {...register("accountId", { setValueAs: (value: string | undefined) => value || undefined })}
              >
                <NativeSelectOption value="">{t("contribution.noAccount")}</NativeSelectOption>
                {active.map((a) => (
                  <NativeSelectOption key={a.id} value={a.id}>
                    {accountLabel(a)} · {a.currencyCode}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="sc-amount"
              required
              label={`${isExchange ? t("contribution.goalAmount") : tc("fields.amount")} (${currencyCode})`}
              error={errors.amount?.message}
            >
              <Input
                id="sc-amount"
                {...amountInput}
                min={amountInput.step}
                autoFocus
                aria-invalid={!!errors.amount}
                {...register("amount", { setValueAs: toOptionalAmount })}
              />
            </FormField>
            {isExchange && (
              <FormField
                id="sc-account-amount"
                required
                label={`${isWithdrawal ? t("contribution.addedAmount") : t("contribution.takenAmount")} (${accountCurrencyCode})`}
                hint={rate ? tc("fields.rate", { rate }) : undefined}
                error={errors.accountAmount?.message}
              >
                <Input
                  id="sc-account-amount"
                  {...accountAmountInput}
                  min={accountAmountInput.step}
                  aria-invalid={!!errors.accountAmount}
                  {...register("accountAmount", { setValueAs: toOptionalAmount, shouldUnregister: true })}
                />
              </FormField>
            )}
            <FormField id="sc-date" required label={tc("fields.date")} error={errors.contributedAt?.message}>
              <Input id="sc-date" type="date" max={todayDateOnly()} {...register("contributedAt")} />
            </FormField>
          </div>
          <FormField id="sc-note" label={tc("fields.note")} error={errors.note?.message}>
            <Input id="sc-note" placeholder={tc("fields.notePlaceholder")} {...register("note")} />
          </FormField>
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
