"use client"

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { TRPCClientError } from "@trpc/client"
import { useT } from "next-i18next/client"
import { useRouter } from "next/navigation"
import { useForm, useWatch } from "react-hook-form"
import toast from "react-hot-toast"
import { useStartSession } from "@/lib/auth/use-start-session"
import trpc from "@/lib/trpc/client"
import {
  getBrowserDeviceName,
  getOrCreateDeviceKeyPair,
  PUBLIC_KEY_ALGORITHM,
  setStoredDeviceId,
} from "@/lib/device/device-crypto"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { getApiErrorMessage } from "@/lib/toast/run-with-toast"
import { useCountdown } from "@/hooks/use-countdown"
import {
  getAuthOtpValidation,
  getAuthRegisterValidation,
  type ZodValidationOTPCodeForm,
  type ZodValidationRegister,
  type ZodValidationRegisterInput,
} from "@workspace/shared/schema/auth"
import { OTP_LENGTH, REGISTER_NS, RESEND_COOLDOWN_SECONDS } from "../register.constants"

export type RegisterStep = "details" | "code"

const EMPTY_DETAILS: ZodValidationRegisterInput = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
}

/** The server ended the pending registration (email or phone already used): back to the details. */
const isConflict = (error: unknown) => error instanceof TRPCClientError && error.data?.code === "CONFLICT"

/** Details fields the server can flag (e.g. "already registered"). */
const SERVER_FIELDS = ["email", "phone"] as const

/** Localized per-field messages the server sent with the error (`error.data.fieldErrors`). */
const getServerFieldErrors = (error: unknown) => {
  if (!(error instanceof TRPCClientError)) return []
  const fieldErrors = (error.data as { fieldErrors?: Record<string, unknown> } | undefined)?.fieldErrors
  return SERVER_FIELDS.flatMap((name) => {
    const message = fieldErrors?.[name]
    return typeof message === "string" && message ? [{ name, message }] : []
  })
}

/**
 * Self-registration in two steps: details -> email code. The same shared schemas run here and on the
 * server. There is no role field: the server always creates a USER account.
 */
export const useRegisterForm = () => {
  const { t } = useT(REGISTER_NS)
  const locale = useAppLocale()
  const router = useRouter()
  const startSession = useStartSession()
  const cooldown = useCountdown()

  const [step, setStep] = useState<RegisterStep>("details")
  const [email, setEmail] = useState("")
  const [statusMessage, setStatusMessage] = useState("")
  // "Remember me": chosen on the details step, sent with the code.
  const [rememberMe, setRememberMe] = useState(true)

  const registerMutation = trpc.app.auth.register.useMutation()
  const resendMutation = trpc.app.auth.resendRegisterCode.useMutation()
  const verifyMutation = trpc.app.auth.verifyRegister.useMutation()

  const schemas = useMemo(
    () => ({
      details: getAuthRegisterValidation(locale).zodValidationRegister,
      code: getAuthOtpValidation(locale).zodValidationOTPCodeForm,
    }),
    [locale]
  )

  const detailsForm = useForm<ZodValidationRegisterInput, unknown, ZodValidationRegister>({
    resolver: zodResolver(schemas.details),
    defaultValues: EMPTY_DETAILS,
  })

  const codeForm = useForm<ZodValidationOTPCodeForm>({
    resolver: zodResolver(schemas.code),
    defaultValues: { code: "" },
  })
  const code = useWatch({ control: codeForm.control, name: "code" })
  // The code last sent to the server: the same code is never auto-sent twice (no loop after an error).
  const lastSubmittedCode = useRef<string | null>(null)

  const fallback = t("error.requestFailed")
  // Blocks a second submit in the moment before the button is disabled.
  const isSubmittingDetails = useRef(false)

  /**
   * Shows the server's field messages under their inputs (FormMessage). They clear when the
   * field is edited (react-hook-form re-validates a field on change after a submit).
   * Returns false when the error has no field messages.
   */
  const showServerFieldErrors = (error: unknown): boolean => {
    const fieldErrors = getServerFieldErrors(error)
    fieldErrors.forEach(({ name, message }) => {
      detailsForm.setError(name, { type: "server", message })
    })
    return fieldErrors.length > 0
  }

  const sendCode = async (values: ZodValidationRegister) => {
    if (isSubmittingDetails.current) return
    isSubmittingDetails.current = true
    detailsForm.clearErrors("root")
    try {
      const result = await registerMutation.mutateAsync(values)
      if (!result.success) {
        detailsForm.setError("root", { type: "server", message: result.message || fallback })
        return
      }
      setEmail(values.email.trim())
      codeForm.reset({ code: "" })
      lastSubmittedCode.current = null
      setStatusMessage(result.message || "")
      cooldown.start(RESEND_COOLDOWN_SECONDS)
      setStep("code")
    } catch (error) {
      // Email / phone already registered: the messages go under those inputs.
      if (showServerFieldErrors(error)) return
      detailsForm.setError("root", { type: "server", message: getApiErrorMessage(error, fallback) })
    } finally {
      isSubmittingDetails.current = false
    }
  }

  const resendCode = async () => {
    lastSubmittedCode.current = null
    codeForm.clearErrors("root")
    setStatusMessage("")
    codeForm.setValue("code", "")
    try {
      const result = await resendMutation.mutateAsync()
      if (!result.success) {
        codeForm.setError("root", { type: "server", message: result.message || fallback })
        return
      }
      cooldown.start(RESEND_COOLDOWN_SECONDS)
      setStatusMessage(result.message || t("code.sent"))
    } catch (error) {
      codeForm.setError("root", { type: "server", message: getApiErrorMessage(error, fallback) })
    }
  }

  const verify = async (values: ZodValidationOTPCodeForm) => {
    lastSubmittedCode.current = values.code
    codeForm.clearErrors("root")
    setStatusMessage("")
    try {
      const deviceRecord = await getOrCreateDeviceKeyPair()
      if (!deviceRecord?.publicKeySpki) {
        codeForm.setError("root", { type: "server", message: t("error.deviceSecurityUnavailable") })
        return
      }

      const result = await verifyMutation.mutateAsync({
        code: values.code,
        publicKey: deviceRecord.publicKeySpki,
        publicKeyAlgorithm: PUBLIC_KEY_ALGORITHM,
        deviceName: getBrowserDeviceName(),
        rememberMe,
      })
      if (!result.success) {
        codeForm.setError("root", { type: "server", message: result.message || fallback })
        return
      }

      const responseData = result.data as { deviceId?: string } | undefined
      if (responseData?.deviceId) {
        await setStoredDeviceId(responseData.deviceId)
      }

      await startSession()
      toast.success(result.message || t("toast.registered"))
      router.replace("/dashboard")
      router.refresh()
    } catch (error) {
      const message = getApiErrorMessage(error, fallback)
      if (isConflict(error)) {
        // Keep what the user typed so they can change the phone (or sign in instead).
        setStep("details")
        if (!showServerFieldErrors(error)) detailsForm.setError("root", { type: "server", message })
        return
      }
      codeForm.setValue("code", "")
      codeForm.setError("root", { type: "server", message })
    }
  }

  const changeDetails = () => {
    lastSubmittedCode.current = null
    codeForm.reset({ code: "" })
    setStatusMessage("")
    setStep("details")
  }

  // Auto-submit once all 6 digits are in (the button still works).
  const submitCode = useEffectEvent(() => {
    void codeForm.handleSubmit(verify)()
  })
  const isVerifying = verifyMutation.isPending
  const isResending = resendMutation.isPending

  useEffect(() => {
    if (
      step === "code" &&
      code.length === OTP_LENGTH &&
      !isVerifying &&
      !isResending &&
      lastSubmittedCode.current !== code
    ) {
      submitCode()
    }
  }, [step, code, isVerifying, isResending])

  return {
    step,
    email,
    detailsForm,
    codeForm,
    code,
    statusMessage,
    rememberMe,
    setRememberMe,
    cooldownSeconds: cooldown.seconds,
    isSending: registerMutation.isPending,
    isResending,
    isVerifying,
    sendCode,
    resendCode,
    verify,
    changeDetails,
  }
}
