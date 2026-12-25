"use client"

import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { getFinanceDebtsValidation, type ZodValidationAddDebtPayment } from "@workspace/shared/schema/finance"
import { FormField } from "@/components/finance/form-field"
import { MoneyText } from "@/components/finance/money-text"
import { todayDateOnly } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useAccountLabel, type FinanceAccount } from "@/features/finance/accounts"
import { COMMON_NS, NS } from "../debts.constants"
import type { Debt } from "../debts.types"

interface Props {
  debt: Debt | null
  accounts: FinanceAccount[]
  onOpenChange: (open: boolean) => void
  onSave: (values: ZodValidationAddDebtPayment) => Promise<unknown>
}

export function DebtPaymentDialog({ debt, accounts, onOpenChange, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const { accountLabel } = useAccountLabel()
  const active = accounts.filter((a) => a.isActive)

  const form = useForm<ZodValidationAddDebtPayment>({
    resolver: zodResolver(getFinanceDebtsValidation(locale).zodValidationAddDebtPayment),
  })
  const { register, handleSubmit, reset, formState } = form
  const errors = formState.errors

  useEffect(() => {
    if (!debt) return
    const defaultAccount = active.find((a) => a.isDefault) ?? active[0]
    reset({
      debtId: debt.id,
      accountId: defaultAccount?.id ?? "",
      amount: debt.remainingAmount,
      paidAt: todayDateOnly(),
      note: "",
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when a debt is selected
  }, [debt])

  const submit = handleSubmit(async (values) => {
    try {
      await onSave(values)
      onOpenChange(false)
    } catch {
      // Error toast already shown (for example: more than the remaining amount).
    }
  })

  const iOwe = debt?.direction === "MONEY_I_OWE"

  return (
    <Dialog open={debt !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{iOwe ? t("payment.payTitle") : t("payment.receiveTitle")}</DialogTitle>
        </DialogHeader>
        {debt && (
          <p className="text-sm text-muted-foreground">
            {debt.personName} · {t("payment.remaining")}: <MoneyText amount={debt.remainingAmount} className="font-medium text-foreground" />
          </p>
        )}
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("payment.noAccounts")}</p>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <FormField
              id="dp-account"
              required
              label={iOwe ? t("payment.fromAccount") : t("payment.toAccount")}
              error={errors.accountId?.message}
              hint={iOwe ? t("payment.expenseHint") : t("payment.incomeHint")}
            >
              <NativeSelect id="dp-account" className="w-full" {...register("accountId")}>
                {active.map((a) => (
                  <NativeSelectOption key={a.id} value={a.id}>
                    {accountLabel(a)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="dp-amount" required label={tc("fields.amount")} error={errors.amount?.message}>
                <Input
                  id="dp-amount"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={debt?.remainingAmount}
                  step={1}
                  aria-invalid={!!errors.amount}
                  {...register("amount", { valueAsNumber: true })}
                />
              </FormField>
              <FormField id="dp-date" required label={tc("fields.date")} error={errors.paidAt?.message}>
                <Input id="dp-date" type="date" max={todayDateOnly()} {...register("paidAt")} />
              </FormField>
            </div>
            <FormField id="dp-note" label={tc("fields.note")} error={errors.note?.message}>
              <Input id="dp-note" placeholder={tc("fields.notePlaceholder")} {...register("note")} />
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
        )}
      </DialogContent>
    </Dialog>
  )
}
