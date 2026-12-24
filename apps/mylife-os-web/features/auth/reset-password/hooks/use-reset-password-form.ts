"use client"

import { useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { TRPCClientError } from "@trpc/client"
import { useT } from "next-i18next/client"
import { useForm } from "react-hook-form"
import trpc from "@/lib/trpc/client"
import { useCountdown } from "@/hooks/use-countdown"
import {
  getAuthOtpValidation,
  type ZodValidationClientResetPassword,
  type ZodValidationSendOTPToEmail,
} from "@workspace/shared/schema/auth"
import type { Locale } from "@workspace/shared/locale/common"
import { RESET_PASSWORD_NS, RESEND_COOLDOWN_SECONDS } from "../reset-password.constants"

export type ResetPasswordStep = "email" | "reset" | "done"

const errorMessage = (error: unknown, fallback: string) => {
  if (error instanceof TRPCClientError || error instanceof Error) {
    return error.message || fallback
  }
  return fallback
}

export const useResetPasswordForm = () => {
  const { t, i18n } = useT(RESET_PASSWORD_NS)
  const locale: Locale = i18n.language?.startsWith("lo") ? "lo" : "en"
  const cooldown = useCountdown()

  const [step, setStep] = useState<ResetPasswordStep>("email")
  const [email, setEmail] = useState("")
  const [statusMessage, setStatusMessage] = useState("")

  const sendMutation = trpc.app.auth.sendResetPasswordOTP.useMutation()
  const resendMutation = trpc.app.auth.resendResetPasswordOTP.useMutation()
  const resetMutation = trpc.app.auth.resetPassword.useMutation()

  const schemas = useMemo(() => getAuthOtpValidation(locale), [locale])

  const emailForm = useForm<ZodValidationSendOTPToEmail>({
    resolver: zodResolver(schemas.zodValidationSendOTPToEmail),
    defaultValues: { email: "" },
  })

  const resetForm = useForm<ZodValidationClientResetPassword>({
    resolver: zodResolver(schemas.zodValidationClientResetPassword),
    defaultValues: { code: "", password: "", confirmPassword: "" },
  })

  const sendCode = async (values: ZodValidationSendOTPToEmail) => {
    emailForm.clearErrors("root")
    try {
      const result = await sendMutation.mutateAsync({ email: values.email })
      if (!result.success) {
        emailForm.setError("root", { type: "server", message: result.message || t("error.requestFailed") })
        return
      }
      setEmail(values.email.trim())
      resetForm.reset({ code: "", password: "", confirmPassword: "" })
      setStatusMessage(result.message || "")
      cooldown.start(RESEND_COOLDOWN_SECONDS)
      setStep("reset")
    } catch (error) {
      emailForm.setError("root", { type: "server", message: errorMessage(error, t("error.requestFailed")) })
    }
  }

  const resendCode = async () => {
    resetForm.clearErrors("root")
    setStatusMessage("")
    resetForm.setValue("code", "")
    try {
      const result = await resendMutation.mutateAsync()
      if (!result.success) {
        resetForm.setError("root", { type: "server", message: result.message || t("error.requestFailed") })
        return
      }
      cooldown.start(RESEND_COOLDOWN_SECONDS)
      setStatusMessage(result.message || t("reset.sent"))
    } catch (error) {
      resetForm.setError("root", { type: "server", message: errorMessage(error, t("error.requestFailed")) })
    }
  }

  const resetPassword = async (values: ZodValidationClientResetPassword) => {
    resetForm.clearErrors("root")
    setStatusMessage("")
    try {
      // confirmPassword is checked on the client only; the server gets code + password.
      const result = await resetMutation.mutateAsync({
        code: values.code,
        password: values.password,
      })
      if (!result.success) {
        resetForm.setError("root", { type: "server", message: result.message || t("error.requestFailed") })
        return
      }
      resetForm.reset({ code: "", password: "", confirmPassword: "" })
      setStep("done")
    } catch (error) {
      resetForm.setValue("code", "")
      resetForm.setError("root", { type: "server", message: errorMessage(error, t("error.requestFailed")) })
    }
  }

  const changeEmail = () => {
    resetForm.reset({ code: "", password: "", confirmPassword: "" })
    setStatusMessage("")
    setStep("email")
  }

  return {
    step,
    email,
    emailForm,
    resetForm,
    statusMessage,
    cooldownSeconds: cooldown.seconds,
    isSending: sendMutation.isPending,
    isResending: resendMutation.isPending,
    isResetting: resetMutation.isPending,
    sendCode,
    resendCode,
    resetPassword,
    changeEmail,
  }
}
