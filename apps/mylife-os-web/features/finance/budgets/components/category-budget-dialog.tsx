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
import {
  getFinanceBudgetsValidation,
  getFinanceFieldValidation,
  type ZodValidationSetCategoryBudget,
} from "@workspace/shared/schema/finance"
import { FormField } from "@/components/common/form-field"
import { moneyInputProps, toOptionalAmount } from "@/lib/finance/money-input"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import type { FinanceCategory } from "@/features/finance/categories"
import { COMMON_NS, NS } from "../budgets.constants"
import type { CategoryBudget } from "../budgets.types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  monthlyBudgetId: string
  /** Currency of the monthly budget. */
  currencyCode: string
  /** Set when editing an existing row (the category is then fixed). */
  editing: CategoryBudget | null
  /** Expense categories that do not have a budget yet this month. */
  availableCategories: FinanceCategory[]
  onSave: (values: ZodValidationSetCategoryBudget) => Promise<unknown>
}

export function CategoryBudgetDialog({ open, onOpenChange, monthlyBudgetId, currencyCode, editing, availableCategories, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()

  const form = useForm<ZodValidationSetCategoryBudget>({
    resolver: zodResolver(getFinanceBudgetsValidation(locale).zodValidationSetCategoryBudget),
  })
  const { register, handleSubmit, reset, setError, formState } = form
  const errors = formState.errors

  useEffect(() => {
    if (!open) return
    reset({
      monthlyBudgetId,
      categoryId: editing?.categoryId ?? availableCategories[0]?.id ?? "",
      plannedAmount: editing?.plannedAmount ?? (undefined as unknown as number),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the dialog opens
  }, [open, editing, monthlyBudgetId])

  const submit = handleSubmit(async (values) => {
    const issue = getFinanceFieldValidation(locale).currencyAmountIssue(values.plannedAmount, currencyCode)
    if (issue) return setError("plannedAmount", { message: issue }, { shouldFocus: true })
    try {
      await onSave(values)
      onOpenChange(false)
    } catch {
      // Error toast already shown.
    }
  })

  const noCategories = !editing && availableCategories.length === 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? t("categoryForm.editTitle", { name: editing.categoryName }) : t("categoryForm.newTitle")}</DialogTitle>
        </DialogHeader>

        {noCategories ? (
          <p className="text-sm text-muted-foreground">{t("categoryForm.noCategories")}</p>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            {!editing && (
              <FormField id="cb-category" required label={tc("fields.category")} error={errors.categoryId?.message}>
                <NativeSelect id="cb-category" className="w-full" {...register("categoryId")}>
                  {availableCategories.map((c) => (
                    <NativeSelectOption key={c.id} value={c.id}>
                      {c.icon ? `${c.icon} ` : ""}
                      {c.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </FormField>
            )}
            <FormField
              id="cb-amount"
              required
              label={`${t("categoryForm.plannedAmount")} (${currencyCode})`}
              error={errors.plannedAmount?.message}
            >
              <Input
                id="cb-amount"
                {...moneyInputProps(currencyCode)}
                min={0}
                autoFocus
                {...register("plannedAmount", { setValueAs: toOptionalAmount })}
              />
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
