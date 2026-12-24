"use client"

import { useEffect, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { Textarea } from "@workspace/ui/components/textarea"
import { cn } from "@workspace/ui/lib/utils"
import {
  DEBT_DIRECTIONS,
  DEBT_STATUSES,
  getFinanceDebtsValidation,
  type DebtStatus,
  type ZodValidationCreateDebt,
} from "@workspace/shared/schema/finance"
import { FormField } from "@/components/finance/form-field"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useContactOptions } from "@/features/finance/contacts"
import { COMMON_NS, NS } from "../debts.constants"
import type { Debt } from "../debts.types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  debt: Debt | null
  onCreate: (values: ZodValidationCreateDebt) => Promise<unknown>
  /** Direction cannot change after creation; status can only be set when editing. `values` carries the contact link. */
  onUpdate: (debt: Debt, values: Omit<ZodValidationCreateDebt, "direction">, status: DebtStatus) => Promise<unknown>
}

export function DebtFormDialog({ open, onOpenChange, debt, onCreate, onUpdate }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const [status, setStatus] = useState<DebtStatus>("ACTIVE")
  const [contactId, setContactId] = useState<string | null>(null)
  const { contacts } = useContactOptions(open)
  // A debt linked to a contact archived since keeps it in the list, so the link is not lost on save.
  const linked = debt?.contact
  const contactOptions = contacts.map((c) => ({ id: c.id, name: c.name, archived: false }))
  if (linked && !contactOptions.some((c) => c.id === linked.id)) {
    contactOptions.push({ id: linked.id, name: linked.name, archived: true })
  }

  const form = useForm<ZodValidationCreateDebt>({
    resolver: zodResolver(getFinanceDebtsValidation(locale).zodValidationCreateDebt),
  })
  const { register, handleSubmit, reset, formState, control, setValue } = form
  const errors = formState.errors
  const direction = useWatch({ control, name: "direction" })

  // Fill the form each time the dialog opens or gets another debt. The status is set during
  // render (React's "adjust state when a prop changes" pattern); the form reset stays an effect.
  const [syncedWith, setSyncedWith] = useState<{ open: boolean; debt: Debt | null } | null>(null)
  if (!syncedWith || syncedWith.open !== open || syncedWith.debt !== debt) {
    setSyncedWith({ open, debt })
    if (open) {
      setStatus(debt?.status ?? "ACTIVE")
      setContactId(debt?.contact?.id ?? null)
    }
  }

  useEffect(() => {
    if (!open) return
    reset({
      direction: debt?.direction ?? "MONEY_I_OWE",
      personName: debt?.personName ?? "",
      title: debt?.title ?? "",
      description: debt?.description ?? "",
      principalAmount: debt?.principalAmount ?? (undefined as unknown as number),
      dueDate: debt?.dueDate ?? "",
    })
  }, [open, debt, reset])

  const chooseContact = (id: string) => {
    const chosen = contactOptions.find((c) => c.id === id)
    setContactId(chosen?.id ?? null)
    if (chosen) setValue("personName", chosen.name, { shouldValidate: formState.isSubmitted, shouldDirty: true })
  }

  const submit = handleSubmit(async ({ direction: dir, ...rest }) => {
    try {
      if (debt) await onUpdate(debt, { ...rest, contactId }, status)
      else await onCreate({ direction: dir, ...rest, contactId })
      onOpenChange(false)
    } catch {
      // Error toast already shown.
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{debt ? t("form.editTitle") : t("form.newTitle")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div
            role="radiogroup"
            aria-label={t("form.direction")}
            aria-disabled={!!debt}
            className={cn("grid grid-cols-2 gap-1 rounded-xl bg-muted p-1", debt && "pointer-events-none opacity-80")}
          >
            {DEBT_DIRECTIONS.map((value) => (
              <label
                key={value}
                className={cn(
                  "rounded-lg py-2 text-center text-sm font-medium transition-colors",
                  "cursor-pointer",
                  direction === value
                    ? value === "MONEY_I_OWE"
                      ? "bg-card text-expense shadow-sm ring-1 ring-expense/40"
                      : "bg-card text-income shadow-sm ring-1 ring-income/40"
                    : "text-muted-foreground"
                )}
              >
                <input type="radio" value={value} className="sr-only" tabIndex={debt ? -1 : undefined} {...register("direction")} />
                {tc(`debtDirection.${value}`)}
              </label>
            ))}
          </div>

          <FormField id="db-contact" label={t("form.contact")} hint={t("form.contactHint")}>
            <NativeSelect id="db-contact" className="w-full" value={contactId ?? ""} onChange={(e) => chooseContact(e.target.value)}>
              <NativeSelectOption value="">{t("form.noContact")}</NativeSelectOption>
              {contactOptions.map((c) => (
                <NativeSelectOption key={c.id} value={c.id}>
                  {c.archived ? t("form.archivedContact", { name: c.name }) : c.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="db-person" required label={t("form.personName")} error={errors.personName?.message}>
              <Input id="db-person" aria-invalid={!!errors.personName} {...register("personName")} />
            </FormField>
            <FormField id="db-title" label={t("form.title")} error={errors.title?.message}>
              <Input id="db-title" placeholder={t("form.titlePlaceholder")} {...register("title")} />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="db-amount" required label={tc("fields.amount")} error={errors.principalAmount?.message}>
              <Input
                id="db-amount"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                aria-invalid={!!errors.principalAmount}
                {...register("principalAmount", { valueAsNumber: true })}
              />
            </FormField>
            <FormField id="db-due" label={t("form.dueDate")} error={errors.dueDate?.message}>
              <Input id="db-due" type="date" {...register("dueDate")} />
            </FormField>
          </div>

          <FormField id="db-desc" label={tc("fields.description")} error={errors.description?.message}>
            <Textarea id="db-desc" rows={2} {...register("description")} />
          </FormField>

          {debt && (
            <FormField id="db-status" label={t("form.status")} hint={t("form.statusHint")}>
              <NativeSelect id="db-status" className="w-full" value={status} onChange={(e) => setStatus(e.target.value as DebtStatus)}>
                {DEBT_STATUSES.map((value) => (
                  <NativeSelectOption key={value} value={value}>
                    {tc(`debtStatus.${value}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
          )}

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
