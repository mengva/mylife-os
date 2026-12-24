"use client"

import { useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { TRPCClientError } from "@trpc/client"
import { useT } from "next-i18next/client"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import toast from "react-hot-toast"
import trpc from "@/lib/trpc/client"
import {
  getBrowserDeviceName,
  getOrCreateDeviceKeyPair,
  PUBLIC_KEY_ALGORITHM,
  setStoredDeviceId,
} from "@/lib/device/device-crypto"
import { useCountdown } from "@/hooks/use-countdown"
import {
  getAuthOtpValidation,
  type ZodValidationOTPCodeForm,
  type ZodValidationSendOTPToEmail,
} from "@workspace/shared/schema/auth"
import type { Locale } from "@workspace/shared/locale/common"
import { LOGIN_EMAIL_CODE_NS, RESEND_COOLDOWN_SECONDS } from "../login-email-code.constants"

export type LoginEmailCodeStep = "email" | "code"

const errorMessage = (error: unknown, fallback: string) => {
  if (error instanceof TRPCClientError || error instanceof Error) {
    return error.message || fallback
  }
  return fallback
}

export const useLoginEmailCode = () => {
  const { t, i18n } = useT(LOGIN_EMAIL_CODE_NS)
  const locale: Locale = i18n.language?.startsWith("lo") ? "lo" : "en"
  const router = useRouter()
  const utils = trpc.useUtils()
  const cooldown = useCountdown()

  const [step, setStep] = useState<LoginEmailCodeStep>("email")
  const [email, setEmail] = useState("")
  const [statusMessage, setStatusMessage] = useState("")
  // "Remember me": chosen on the email step, sent with the code.
  const [rememberMe, setRememberMe] = useState(true)

  const sendMutation = trpc.app.auth.sendCodeSignInOTP.useMutation()
  const resendMutation = trpc.app.auth.resendCodeSignInOTP.useMutation()
  const signInMutation = trpc.app.auth.signInOTP.useMutation()

  const schemas = useMemo(() => getAuthOtpValidation(locale), [locale])

  const emailForm = useForm<ZodValidationSendOTPToEmail>({
    resolver: zodResolver(schemas.zodValidationSendOTPToEmail),
    defaultValues: { email: "" },
  })

  const codeForm = useForm<ZodValidationOTPCodeForm>({
    resolver: zodResolver(schemas.zodValidationOTPCodeForm),
    defaultValues: { code: "" },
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
      codeForm.reset({ code: "" })
      setStatusMessage("")
      cooldown.start(RESEND_COOLDOWN_SECONDS)
      setStep("code")
    } catch (error) {
      emailForm.setError("root", { type: "server", message: errorMessage(error, t("error.requestFailed")) })
    }
  }

  const resendCode = async () => {
    codeForm.clearErrors("root")
    setStatusMessage("")
    codeForm.setValue("code", "")
    try {
      const result = await resendMutation.mutateAsync()
      if (!result.success) {
        codeForm.setError("root", { type: "server", message: result.message || t("error.requestFailed") })
        return
      }
      cooldown.start(RESEND_COOLDOWN_SECONDS)
      setStatusMessage(result.message || t("code.sent"))
    } catch (error) {
      codeForm.setError("root", { type: "server", message: errorMessage(error, t("error.requestFailed")) })
    }
  }

  const signIn = async (values: ZodValidationOTPCodeForm) => {
    codeForm.clearErrors("root")
    setStatusMessage("")
    try {
      const deviceRecord = await getOrCreateDeviceKeyPair()
      if (!deviceRecord?.publicKeySpki) {
        codeForm.setError("root", { type: "server", message: t("error.deviceSecurityUnavailable") })
        return
      }

      const result = await signInMutation.mutateAsync({
        code: values.code,
        publicKey: deviceRecord.publicKeySpki,
        publicKeyAlgorithm: PUBLIC_KEY_ALGORITHM,
        deviceName: getBrowserDeviceName(),
        rememberMe,
      })
      if (!result.success) {
        codeForm.setError("root", { type: "server", message: result.message || t("error.requestFailed") })
        return
      }

      const responseData = result.data as { deviceId?: string } | undefined
      if (responseData?.deviceId) {
        await setStoredDeviceId(responseData.deviceId)
      }

      await utils.app.auth.getSession.invalidate()
      toast.success(t("toast.signedIn"))
      router.replace("/dashboard")
      router.refresh()
    } catch (error) {
      codeForm.setValue("code", "")
      codeForm.setError("root", { type: "server", message: errorMessage(error, t("error.requestFailed")) })
    }
  }

  const changeEmail = () => {
    codeForm.reset({ code: "" })
    setStatusMessage("")
    setStep("email")
  }

  return {
    step,
    email,
    emailForm,
    codeForm,
    statusMessage,
    rememberMe,
    setRememberMe,
    cooldownSeconds: cooldown.seconds,
    isSending: sendMutation.isPending,
    isResending: resendMutation.isPending,
    isSigningIn: signInMutation.isPending,
    sendCode,
    resendCode,
    signIn,
    changeEmail,
  }
}
