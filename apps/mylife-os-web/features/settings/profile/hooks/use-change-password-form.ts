"use client"

import { useMemo } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { TRPCClientError } from "@trpc/client"
import { useT } from "next-i18next/client"
import { useForm } from "react-hook-form"
import toast from "react-hot-toast"
import { getAuthChangePasswordValidation, type ZodValidationChangePassword } from "@workspace/shared/schema/auth"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { getApiErrorMessage } from "@/lib/toast/run-with-toast"
import trpc from "@/lib/trpc/client"
import { NS } from "../profile.constants"

/** The server's message for the current password, when that was the problem. */
const getCurrentPasswordError = (error: unknown): string | undefined =>
  error instanceof TRPCClientError
    ? (error.data as { fieldErrors?: { currentPassword?: string } } | undefined)?.fieldErrors?.currentPassword
    : undefined

/** New password while signed in. The server signs out every other device; this one stays signed in. */
export function useChangePasswordForm(onDone: () => void) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const utils = trpc.useUtils()
  const mutation = trpc.app.auth.changePassword.useMutation({
    // The overview counts the sessions.
    onSuccess: () => utils.app.settings.profile.invalidate(),
  })
  const schema = useMemo(() => getAuthChangePasswordValidation(locale).zodValidationChangePassword, [locale])
  const form = useForm<ZodValidationChangePassword>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  })

  const submit = form.handleSubmit(async (values) => {
    try {
      const result = await mutation.mutateAsync(values)
      toast.success(result.message)
      onDone()
    } catch (error) {
      const message = getCurrentPasswordError(error)
      if (message) form.setError("currentPassword", { type: "server", message }, { shouldFocus: true })
      else form.setError("root", { type: "server", message: getApiErrorMessage(error, t("password.error")) })
    }
  })

  return { form, submit }
}
