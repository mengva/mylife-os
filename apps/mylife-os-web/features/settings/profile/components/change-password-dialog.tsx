"use client"

import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { useT } from "next-i18next/client"
import { useWatch } from "react-hook-form"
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
import type { ZodValidationChangePassword } from "@workspace/shared/schema/auth"
import { PasswordStrength } from "@/components/common/password-strength"
import { useChangePasswordForm } from "../hooks/use-change-password-form"
import { NS } from "../profile.constants"
import { ProfileField } from "./profile-field"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ChangePasswordDialog({ open, onOpenChange }: Props) {
  const { t } = useT(NS)
  const [saving, setSaving] = useState(false)

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("password.title")}</DialogTitle>
          <DialogDescription>{t("password.description")}</DialogDescription>
        </DialogHeader>
        {/* Gone when the dialog closes, and the typed passwords with it. */}
        <ChangePasswordForm onSavingChange={setSaving} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function ChangePasswordForm({ onSavingChange, onClose }: { onSavingChange: (saving: boolean) => void; onClose: () => void }) {
  const { t } = useT(NS)
  const [visible, setVisible] = useState(false)
  const { form, submit } = useChangePasswordForm(onClose)
  const { errors, isSubmitting } = form.formState
  const password = useWatch({ control: form.control, name: "password" })

  const field = (name: keyof ZodValidationChangePassword, autoComplete: "current-password" | "new-password") => {
    const id = `change-${name}`
    return (
      <ProfileField id={id} required label={t(`password.${name}`)} error={errors[name]?.message}>
        <Input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          spellCheck={false}
          disabled={isSubmitting}
          aria-invalid={!!errors[name]}
          aria-describedby={errors[name] ? `${id}-error` : undefined}
          {...form.register(name)}
        />
      </ProfileField>
    )
  }

  return (
    <form
      onSubmit={async (event) => {
        onSavingChange(true)
        await submit(event)
        onSavingChange(false)
      }}
      className="space-y-4"
      noValidate
    >
      {field("currentPassword", "current-password")}
      <div>
        {field("password", "new-password")}
        <PasswordStrength value={password} />
      </div>
      {field("confirmPassword", "new-password")}

      <Button type="button" variant="outline" size="sm" onClick={() => setVisible((value) => !value)} aria-pressed={visible}>
        {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        {visible ? t("password.hide") : t("password.show")}
      </Button>

      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}

      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
          {t("password.cancel")}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t("password.saving") : t("password.submit")}
        </Button>
      </DialogFooter>
    </form>
  )
}
