"use client"

import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import {
  getFinanceSavingsValidation,
  type ZodValidationAddSavingsContribution,
} from "@/server/packages/schema/finance"
import { FormField } from "@/components/finance/form-field"
import { MoneyText } from "@/components/finance/money-text"
import { todayDateOnly } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { COMMON_NS, NS } from "../savings.constants"
import type { ContributionMode, SavingsGoal } from "../savings.types"

interface Props {
  goal: SavingsGoal | null
  mode: ContributionMode
  onOpenChange: (open: boolean) => void
  onSave: (values: ZodValidationAddSavingsContribution) => Promise<unknown>
}

export function ContributionDialog({ goal, mode, onOpenChange, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()

  // The user types a positive amount; a withdrawal is sent as a negative contribution.
  const form = useForm<ZodValidationAddSavingsContribution>({
    resolver: zodResolver(getFinanceSavingsValidation(locale).zodValidationAddSavingsContribution),
  })
  const { register, handleSubmit, reset, formState } = form
  const errors = formState.errors

  useEffect(() => {
    if (!goal) return
    reset({
      savingsGoalId: goal.id,
      amount: undefined as unknown as number,
      note: "",
      contributedAt: todayDateOnly(),
    })
  }, [goal, mode, reset])

  const submit = handleSubmit(async (values) => {
    const amount = Math.abs(values.amount)
    try {
      await onSave({ ...values, amount: mode === "WITHDRAW" ? -amount : amount })
      onOpenChange(false)
    } catch {
      // Error toast already shown.
    }
  })

  return (
    <Dialog open={goal !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === "WITHDRAW" ? t("contribution.withdrawTitle") : t("contribution.depositTitle")}</DialogTitle>
        </DialogHeader>
        {goal && (
          <p className="text-sm text-muted-foreground">
            {goal.title} · {t("contribution.saved")}: <MoneyText amount={goal.savedAmount} className="font-medium text-foreground" />
          </p>
        )}
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="sc-amount" required label={tc("fields.amount")} error={errors.amount?.message}>
              <Input
                id="sc-amount"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                autoFocus
                aria-invalid={!!errors.amount}
                {...register("amount", { valueAsNumber: true })}
              />
            </FormField>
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
