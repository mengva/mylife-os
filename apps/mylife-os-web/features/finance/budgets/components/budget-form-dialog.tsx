"use client"

import { useEffect } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"
import {
  DEFAULT_BUDGET_RATIOS,
  getFinanceBudgetsValidation,
  type ZodValidationUpsertBudget,
} from "@workspace/shared/schema/finance"
import { BUCKET_COLOR_CLASS } from "@/components/finance/category-color"
import { FormField } from "@/components/common/form-field"
import { moneyInputProps, toOptionalAmount } from "@/lib/finance/money-input"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { COMMON_NS, NS } from "../budgets.constants"
import type { BudgetPeriod, MonthlyBudget } from "../budgets.types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  period: BudgetPeriod
  currencyCode: string
  budget: MonthlyBudget | null
  /** Used as the starting planned income for a new budget (e.g. last month's). */
  suggestedIncome: number
  onSave: (values: ZodValidationUpsertBudget) => Promise<unknown>
}

const RATIO_FIELDS = [
  { name: "needsRatio", bucket: "NEEDS" },
  { name: "wantsRatio", bucket: "WANTS" },
  { name: "savingsRatio", bucket: "SAVINGS" },
] as const

export function BudgetFormDialog({ open, onOpenChange, period, currencyCode, budget, suggestedIncome, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()

  const form = useForm<ZodValidationUpsertBudget>({
    resolver: zodResolver(getFinanceBudgetsValidation(locale).zodValidationUpsertBudget),
  })
  const { register, handleSubmit, reset, formState, control } = form
  const errors = formState.errors
  const [needs, wants, savings] = useWatch({ control, name: ["needsRatio", "wantsRatio", "savingsRatio"] })
  const total = (Number(needs) || 0) + (Number(wants) || 0) + (Number(savings) || 0)

  useEffect(() => {
    if (!open) return
    reset({
      month: period.month,
      year: period.year,
      currencyCode,
      plannedIncomeAmount: budget?.plannedIncomeAmount ?? suggestedIncome,
      needsRatio: budget?.needsRatio ?? DEFAULT_BUDGET_RATIOS.needsRatio,
      wantsRatio: budget?.wantsRatio ?? DEFAULT_BUDGET_RATIOS.wantsRatio,
      savingsRatio: budget?.savingsRatio ?? DEFAULT_BUDGET_RATIOS.savingsRatio,
    })
  }, [open, period, currencyCode, budget, suggestedIncome, reset])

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
          <DialogTitle>{budget ? t("form.editTitle") : t("form.newTitle")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormField id="bd-income" required label={`${t("form.plannedIncome")} (${currencyCode})`} error={errors.plannedIncomeAmount?.message}>
            <Input
              id="bd-income"
              {...moneyInputProps(currencyCode)}
              min={0}
              {...register("plannedIncomeAmount", { setValueAs: toOptionalAmount })}
            />
          </FormField>

          <div className="grid grid-cols-3 gap-3">
            {RATIO_FIELDS.map(({ name, bucket }) => (
              <FormField key={name} id={`bd-${name}`} required label={`${tc(`bucket.${bucket}`)} %`} error={errors[name]?.message}>
                <Input
                  id={`bd-${name}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100}
                  step={1}
                  {...register(name, { setValueAs: toOptionalAmount })}
                />
              </FormField>
            ))}
          </div>

          <div className="space-y-1.5">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
              {RATIO_FIELDS.map(({ name, bucket }) => {
                const value = Number(name === "needsRatio" ? needs : name === "wantsRatio" ? wants : savings) || 0
                return <div key={name} className={BUCKET_COLOR_CLASS[bucket].bar} style={{ width: `${Math.max(0, Math.min(value, 100))}%` }} />
              })}
            </div>
            <p className={cn("text-xs", total === 100 ? "text-muted-foreground" : "text-destructive")}>
              {t("form.ratioTotal", { total })}
            </p>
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
