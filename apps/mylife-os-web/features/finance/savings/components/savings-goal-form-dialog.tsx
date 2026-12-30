"use client"

import { useEffect, useEffectEvent } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect } from "@workspace/ui/components/native-select"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  DEFAULT_CURRENCY_CODE,
  getFinanceSavingsValidation,
  type ZodValidationCreateSavingsGoal,
} from "@workspace/shared/schema/finance"
import { CurrencyOptions } from "@/components/finance/currency-options"
import { FormField } from "@/components/common/form-field"
import { moneyInputProps, toOptionalAmount } from "@/lib/finance/money-input"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useDefaultCurrency } from "@/features/finance/accounts"
import { COMMON_NS, NS } from "../savings.constants"
import type { SavingsGoal } from "../savings.types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  goal: SavingsGoal | null
  onSave: (values: ZodValidationCreateSavingsGoal) => Promise<unknown>
}

export function SavingsGoalFormDialog({ open, onOpenChange, goal, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()

  const form = useForm<ZodValidationCreateSavingsGoal>({
    resolver: zodResolver(getFinanceSavingsValidation(locale).zodValidationCreateSavingsGoal),
  })
  const { register, handleSubmit, reset, resetField, formState, control } = form
  const errors = formState.errors
  const defaultCurrency = useDefaultCurrency()
  const currencyCode = useWatch({ control, name: "currencyCode" }) ?? DEFAULT_CURRENCY_CODE
  // Contributions are in the currency of the goal, so it is fixed once there is one.
  const currencyLocked = !!goal && goal.contributionCount > 0
  const amountInput = moneyInputProps(currencyCode)

  const fillForm = useEffectEvent(() => {
    reset({
      title: goal?.title ?? "",
      description: goal?.description ?? "",
      currencyCode: goal?.currencyCode ?? defaultCurrency,
      targetAmount: goal?.targetAmount ?? (undefined as unknown as number),
      targetDate: goal?.targetDate ?? "",
    })
  })
  useEffect(() => {
    if (open) fillForm()
  }, [open, goal])

  // The preferences arrived after the dialog opened: change only the currency, and only if untouched.
  const applyDefaultCurrency = useEffectEvent(() => {
    if (open && !goal && !formState.dirtyFields.currencyCode) resetField("currencyCode", { defaultValue: defaultCurrency })
  })
  useEffect(() => {
    applyDefaultCurrency()
  }, [defaultCurrency])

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
          <DialogTitle>{goal ? t("form.editTitle") : t("form.newTitle")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormField id="sg-title" required label={t("form.title")} error={errors.title?.message}>
            <Input id="sg-title" placeholder={t("form.titlePlaceholder")} aria-invalid={!!errors.title} {...register("title")} />
          </FormField>
          <FormField id="sg-desc" label={tc("fields.description")} error={errors.description?.message}>
            <Textarea id="sg-desc" rows={2} {...register("description")} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="sg-currency"
              required
              label={tc("fields.currency")}
              hint={currencyLocked ? t("form.currencyLocked") : undefined}
              error={errors.currencyCode?.message}
            >
              {currencyLocked ? (
                <NativeSelect id="sg-currency" className="w-full" value={goal.currencyCode} disabled>
                  <CurrencyOptions saved={goal.currencyCode} />
                </NativeSelect>
              ) : (
                <NativeSelect id="sg-currency" className="w-full" aria-invalid={!!errors.currencyCode} {...register("currencyCode")}>
                  <CurrencyOptions saved={goal?.currencyCode} />
                </NativeSelect>
              )}
            </FormField>
            <FormField id="sg-target" required label={`${t("form.targetAmount")} (${currencyCode})`} error={errors.targetAmount?.message}>
              <Input
                id="sg-target"
                {...amountInput}
                min={amountInput.step}
                aria-invalid={!!errors.targetAmount}
                {...register("targetAmount", { setValueAs: toOptionalAmount })}
              />
            </FormField>
            <FormField id="sg-date" label={t("form.targetDate")} error={errors.targetDate?.message}>
              <Input id="sg-date" type="date" {...register("targetDate")} />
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
