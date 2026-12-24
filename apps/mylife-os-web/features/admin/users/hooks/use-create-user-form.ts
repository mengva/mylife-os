"use client"

import { useEffect, useMemo } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import {
  getAdminUsersValidation,
  type ZodValidationCreateAdminUser,
  type ZodValidationCreateAdminUserInput,
} from "@workspace/shared/schema/admin"
import type { Locale } from "@workspace/shared/locale/common"
import type { AssignableRole } from "../users.types"
import { generatePassword } from "../users.utils"

const emptyValues = (role: AssignableRole, password = ""): ZodValidationCreateAdminUserInput => ({
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  role,
  password,
  confirmPassword: password,
})

/**
 * Create-user form validated with the shared schema (same rules as the server). Resets when opened,
 * with a fresh random password in both password fields (the admin may still type their own).
 */
export function useCreateUserForm(
  open: boolean,
  locale: Locale,
  defaultRole: AssignableRole,
  onSave: (values: ZodValidationCreateAdminUser) => Promise<unknown>,
  onDone: () => void
) {
  const schema = useMemo(() => getAdminUsersValidation(locale).zodValidationCreateAdminUser, [locale])

  const form = useForm<ZodValidationCreateAdminUserInput, unknown, ZodValidationCreateAdminUser>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues(defaultRole),
  })
  const { reset, setValue, clearErrors } = form

  useEffect(() => {
    if (open) reset(emptyValues(defaultRole, generatePassword()))
  }, [open, defaultRole, reset])

  /** Puts a new random password in both fields. */
  const regeneratePassword = () => {
    const password = generatePassword()
    setValue("password", password, { shouldDirty: true })
    setValue("confirmPassword", password, { shouldDirty: true })
    clearErrors(["password", "confirmPassword"])
  }

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSave(values)
      onDone()
    } catch {
      // The error toast is already shown; keep the dialog open so the admin can fix it.
    }
  })

  return { form, submit, regeneratePassword }
}
