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
import { cn } from "@workspace/ui/lib/utils"
import {
  BUDGET_BUCKETS,
  CATEGORY_COLOR_TOKENS,
  CATEGORY_TYPES,
  getFinanceCategoriesValidation,
  type CategoryType,
  type ZodValidationCreateCategory,
} from "@/server/packages/schema/finance"
import { CATEGORY_COLOR_CLASS } from "@/components/finance/category-color"
import { FormField } from "@/components/finance/form-field"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { COMMON_NS, NS } from "../categories.constants"
import type { FinanceCategory } from "../categories.types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  category: FinanceCategory | null
  defaultType: CategoryType
  onSave: (values: ZodValidationCreateCategory) => Promise<unknown>
}

export function CategoryFormDialog({ open, onOpenChange, category, defaultType, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()

  const form = useForm<ZodValidationCreateCategory>({
    resolver: zodResolver(getFinanceCategoriesValidation(locale).zodValidationCreateCategory),
  })
  const { register, handleSubmit, reset, setValue, formState, control } = form
  const errors = formState.errors
  const type = useWatch({ control, name: "type" })
  const color = useWatch({ control, name: "color" })

  useEffect(() => {
    if (!open) return
    reset({
      name: category?.name ?? "",
      type: category?.type ?? defaultType,
      bucket: category ? category.bucket : defaultType === "EXPENSE" ? "NEEDS" : null,
      icon: category?.icon ?? "",
      color: category?.color ?? "brand",
    })
  }, [open, category, defaultType, reset])

  // Income categories never have a bucket.
  useEffect(() => {
    if (type === "INCOME") setValue("bucket", null)
  }, [type, setValue])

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
          <DialogTitle>{category ? t("form.editTitle") : t("form.newTitle")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid grid-cols-[5rem_1fr] gap-4">
            <FormField id="cat-icon" label={t("form.icon")} error={errors.icon?.message}>
              <Input id="cat-icon" maxLength={8} className="text-center text-lg" placeholder="🍜" {...register("icon")} />
            </FormField>
            <FormField id="cat-name" required label={t("form.name")} error={errors.name?.message}>
              <Input id="cat-name" placeholder={t("form.namePlaceholder")} aria-invalid={!!errors.name} {...register("name")} />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="cat-type" required label={tc("fields.type")} error={errors.type?.message}>
              <NativeSelect id="cat-type" className="w-full" {...register("type")}>
                {CATEGORY_TYPES.map((value) => (
                  <NativeSelectOption key={value} value={value}>
                    {tc(`transactionType.${value}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="cat-bucket" label={tc("fields.bucket")} error={errors.bucket?.message} hint={t("form.bucketHint")}>
              <NativeSelect
                id="cat-bucket"
                className="w-full"
                disabled={type === "INCOME"}
                {...register("bucket", { setValueAs: (v) => (v === "" || v == null ? null : v) })}
              >
                <NativeSelectOption value="">{tc("bucket.none")}</NativeSelectOption>
                {BUDGET_BUCKETS.map((value) => (
                  <NativeSelectOption key={value} value={value}>
                    {tc(`bucket.${value}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
          </div>

          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium">{t("form.color")}</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLOR_TOKENS.map((token) => (
                <label
                  key={token}
                  title={tc(`color.${token}`)}
                  className={cn(
                    "grid size-9 cursor-pointer place-items-center rounded-full border-2 border-transparent transition",
                    color === token && "border-ring"
                  )}
                >
                  <input type="radio" value={token} className="sr-only" {...register("color")} />
                  <span className={cn("size-6 rounded-full", CATEGORY_COLOR_CLASS[token].dot)} />
                  <span className="sr-only">{tc(`color.${token}`)}</span>
                </label>
              ))}
            </div>
          </fieldset>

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
