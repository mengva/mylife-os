"use client"

import { useState } from "react"
import { Check, Copy, Eye, EyeOff, RefreshCw, X } from "lucide-react"
import { useT } from "next-i18next/client"
import type { UseFormReturn } from "react-hook-form"
import toast from "react-hot-toast"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import type {
  ZodValidationCreateAdminUser,
  ZodValidationCreateAdminUserInput,
} from "@workspace/shared/schema/admin"
import { FormField } from "@/components/common/form-field"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useCreateUserForm } from "../hooks/use-create-user-form"
import { NS } from "../users.constants"
import type { AssignableRole } from "../users.types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Roles the signed-in admin may give (lower than their own). */
  roles: readonly AssignableRole[]
  onSave: (values: ZodValidationCreateAdminUser) => Promise<unknown>
}

export function CreateUserDialog({ open, onOpenChange, roles, onSave }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const defaultRole: AssignableRole = roles.includes("USER") ? "USER" : (roles[0] ?? "USER")
  const { form, submit, regeneratePassword } = useCreateUserForm(
    open,
    locale,
    defaultRole,
    onSave,
    () => onOpenChange(false)
  )
  const { register, formState } = form
  const errors = formState.errors

  return (
    <Dialog open={open} onOpenChange={(next) => !formState.isSubmitting && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("create.title")}</DialogTitle>
          <DialogDescription>{t("create.description")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="cu-first-name" required label={t("create.firstName")} error={errors.firstName?.message}>
              <Input
                id="cu-first-name"
                autoComplete="off"
                aria-invalid={!!errors.firstName}
                {...register("firstName")}
              />
            </FormField>
            <FormField id="cu-last-name" required label={t("create.lastName")} error={errors.lastName?.message}>
              <Input id="cu-last-name" autoComplete="off" aria-invalid={!!errors.lastName} {...register("lastName")} />
            </FormField>
          </div>

          <FormField id="cu-email" required label={t("create.email")} error={errors.email?.message}>
            <Input
              id="cu-email"
              type="email"
              autoComplete="off"
              placeholder={t("create.emailPlaceholder")}
              aria-invalid={!!errors.email}
              {...register("email")}
            />
          </FormField>

          <FormField
            id="cu-phone"
            required
            label={t("create.phone")}
            hint={t("create.phoneHint")}
            error={errors.phone?.message}
          >
            <Input
              id="cu-phone"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder={t("create.phonePlaceholder")}
              aria-invalid={!!errors.phone}
              {...register("phone")}
            />
          </FormField>

          <FormField id="cu-role" required label={t("create.role")} error={errors.role?.message}>
            <NativeSelect id="cu-role" className="w-full" {...register("role")}>
              {roles.map((role) => (
                <NativeSelectOption key={role} value={role}>
                  {t(`role.${role}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>

          <PasswordFields form={form} onRegenerate={regeneratePassword} disabled={formState.isSubmitting} />

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={formState.isSubmitting}>
              <X className="size-4" />
              {t("confirm.cancel")}
            </Button>
            <Button type="submit" disabled={formState.isSubmitting}>
              <Check className="size-4" />
              {formState.isSubmitting ? t("create.saving") : t("create.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface PasswordFieldsProps {
  form: UseFormReturn<ZodValidationCreateAdminUserInput, unknown, ZodValidationCreateAdminUser>
  onRegenerate: () => void
  disabled: boolean
}

/**
 * Password + confirm, pre-filled with a random password. Show / copy / new buttons, so the admin
 * can pass the password on. Hidden again each time the dialog opens (this unmounts with it).
 */
function PasswordFields({ form, onRegenerate, disabled }: PasswordFieldsProps) {
  const { t } = useT(NS)
  const [visible, setVisible] = useState(false)
  const { register, formState, getValues } = form
  const errors = formState.errors
  const inputType = visible ? "text" : "password"

  const copyPassword = async () => {
    const password = getValues("password")
    if (!password) return
    try {
      await navigator.clipboard.writeText(password)
      toast.success(t("create.passwordCopied"))
    } catch {
      toast.error(t("create.copyFailed"))
    }
  }

  return (
    <div className="space-y-2">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="cu-password" required label={t("create.password")} error={errors.password?.message}>
          <Input
            id="cu-password"
            type={inputType}
            autoComplete="new-password"
            spellCheck={false}
            className="font-mono"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
        </FormField>
        <FormField
          id="cu-confirm-password"
          required
          label={t("create.confirmPassword")}
          error={errors.confirmPassword?.message}
        >
          <Input
            id="cu-confirm-password"
            type={inputType}
            autoComplete="new-password"
            spellCheck={false}
            className="font-mono"
            aria-invalid={!!errors.confirmPassword}
            {...register("confirmPassword")}
          />
        </FormField>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setVisible((value) => !value)}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          {visible ? t("create.hidePassword") : t("create.showPassword")}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => void copyPassword()}>
          <Copy className="size-4" aria-hidden="true" />
          {t("create.copyPassword")}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onRegenerate} disabled={disabled}>
          <RefreshCw className="size-4" aria-hidden="true" />
          {t("create.generatePassword")}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">{t("create.passwordHint")}</p>
    </div>
  )
}
