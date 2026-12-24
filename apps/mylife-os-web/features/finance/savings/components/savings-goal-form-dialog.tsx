"use client"

import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { getFinanceSavingsValidation, type ZodValidationCreateSavingsGoal } from "@workspace/shared/schema/finance"
import { FormField } from "@/components/finance/form-field"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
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
  const { register, handleSubmit, reset, formState } = form
  const errors = formState.errors

  useEffect(() => {
    if (!open) return
    reset({
      title: goal?.title ?? "",
      description: goal?.description ?? "",
      targetAmount: goal?.targetAmount ?? (undefined as unknown as number),
      targetDate: goal?.targetDate ?? "",
    })
  }, [open, goal, reset])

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
            <FormField id="sg-target" required label={t("form.targetAmount")} error={errors.targetAmount?.message}>
              <Input
                id="sg-target"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                aria-invalid={!!errors.targetAmount}
                {...register("targetAmount", { valueAsNumber: true })}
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
