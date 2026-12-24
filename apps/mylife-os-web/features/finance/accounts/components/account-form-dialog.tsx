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
import { Textarea } from "@workspace/ui/components/textarea"
import {
  ACCOUNT_TYPES,
  DEFAULT_CURRENCY_CODE,
  getFinanceAccountsValidation,
  type ZodValidationCreateAccount,
} from "@workspace/shared/schema/finance"
import { FormField } from "@/components/finance/form-field"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { COMMON_NS, NS } from "../accounts.constants"
import type { FinanceAccount } from "../accounts.types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  account: FinanceAccount | null
  onSave: (values: ZodValidationCreateAccount) => Promise<unknown>
}

const emptyValues = (): ZodValidationCreateAccount => ({
  name: "",
  type: "CASH",
  currencyCode: DEFAULT_CURRENCY_CODE,
  openingBalance: 0,
  note: "",
  isDefault: false,
})

export function AccountFormDialog({ open, onOpenChange, account, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()

  const form = useForm<ZodValidationCreateAccount>({
    resolver: zodResolver(getFinanceAccountsValidation(locale).zodValidationCreateAccount),
    defaultValues: emptyValues(),
  })
  const { register, handleSubmit, reset, formState } = form
  const errors = formState.errors

  useEffect(() => {
    if (!open) return
    reset(
      account
        ? {
            name: account.name,
            type: account.type,
            currencyCode: account.currencyCode,
            openingBalance: account.openingBalance,
            note: account.note ?? "",
            isDefault: account.isDefault,
          }
        : emptyValues()
    )
  }, [open, account, reset])

  const submit = handleSubmit(async (values) => {
    try {
      await onSave(values)
      onOpenChange(false)
    } catch {
      // The error toast is already shown; keep the dialog open so the user can fix it.
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{account ? t("form.editTitle") : t("form.newTitle")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormField id="acc-name" required label={t("form.name")} error={errors.name?.message}>
            <Input id="acc-name" placeholder={t("form.namePlaceholder")} aria-invalid={!!errors.name} {...register("name")} />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="acc-type" required label={tc("fields.type")} error={errors.type?.message}>
              <NativeSelect id="acc-type" className="w-full" {...register("type")}>
                {ACCOUNT_TYPES.map((type) => (
                  <NativeSelectOption key={type} value={type}>
                    {tc(`accountType.${type}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="acc-currency" required label={t("form.currency")} error={errors.currencyCode?.message}>
              <Input id="acc-currency" maxLength={3} className="uppercase" aria-invalid={!!errors.currencyCode} {...register("currencyCode")} />
            </FormField>
          </div>

          <FormField
            id="acc-opening"
            required
            label={t("form.openingBalance")}
            hint={t("form.openingBalanceHint")}
            error={errors.openingBalance?.message}
          >
            <Input
              id="acc-opening"
              type="number"
              inputMode="numeric"
              step={1}
              aria-invalid={!!errors.openingBalance}
              {...register("openingBalance", { valueAsNumber: true })}
            />
          </FormField>

          <FormField id="acc-note" label={tc("fields.note")} error={errors.note?.message}>
            <Textarea id="acc-note" rows={2} placeholder={tc("fields.notePlaceholder")} {...register("note")} />
          </FormField>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" {...register("isDefault")} />
            {t("form.isDefault")}
          </label>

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
