"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react"
import Link from "next/link"
import { Loader2, ShieldCheck } from "lucide-react"
import { zodResolver } from "@hookform/resolvers/zod"
import { TRPCClientError } from "@trpc/client"
import { useT } from "next-i18next/client"
import { useRouter } from "next/navigation"
import { useForm, useWatch } from "react-hook-form"
import toast from "react-hot-toast"
import { Button } from "@workspace/ui/components/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import { useStartSession } from "@/lib/auth/use-start-session"
import trpc from "@/lib/trpc/client"
import {
  getBrowserDeviceName,
  getOrCreateDeviceKeyPair,
  PUBLIC_KEY_ALGORITHM,
  setStoredDeviceId,
} from "@/lib/device/device-crypto"
import { zodValidationVerifyOtp } from "@workspace/shared/schema/auth"
import { LOGIN_OTP_NS } from "../login-otp.constants"
import { clearPendingRememberMe, readPendingRememberMe } from "@/lib/auth/remember-me"
import { RequiredMark } from "@/components/common/required-mark"

const errorMessage = (error: unknown, fallback: string) => {
  if (error instanceof TRPCClientError || error instanceof Error) {
    return error.message || fallback
  }
  return fallback
}

const OTP_RESEND_COOLDOWN_SECONDS = 60
const OTP_LENGTH = 6

export function LoginOtpForm() {
  const { t } = useT(LOGIN_OTP_NS)
  const router = useRouter()
  const startSession = useStartSession()
  const [cooldownSeconds, setCooldownSeconds] = useState(OTP_RESEND_COOLDOWN_SECONDS)
  const [resendMessage, setResendMessage] = useState("")
  const lastSubmittedOtpRef = useRef<string | null>(null)

  const verifyMutation = trpc.app.auth.verifyOtp.useMutation()
  const resendMutation = trpc.app.auth.resendOtp.useMutation()
  const form = useForm<{ otp: string }>({
    resolver: zodResolver(zodValidationVerifyOtp.pick({ otp: true })),
    defaultValues: { otp: "" },
  })

  const otpValue = useWatch({ control: form.control, name: "otp" })
  const isVerifying = verifyMutation.isPending
  const isResending = resendMutation.isPending

  useEffect(() => {
    if (cooldownSeconds <= 0) return
    const timer = window.setTimeout(
      () => setCooldownSeconds((remaining) => Math.max(remaining - 1, 0)),
      1000
    )
    return () => window.clearTimeout(timer)
  }, [cooldownSeconds])

  const onSubmit = async (values: { otp: string }) => {
    form.clearErrors("root")
    setResendMessage("")
    lastSubmittedOtpRef.current = values.otp

    try {
      const deviceRecord = await getOrCreateDeviceKeyPair()
      if (!deviceRecord?.publicKeySpki) {
        form.setError("root", {
          type: "server",
          message: t("form.deviceSecurityUnavailable"),
        })
        return
      }

      const result = await verifyMutation.mutateAsync({
        otp: values.otp,
        publicKey: deviceRecord.publicKeySpki,
        publicKeyAlgorithm: PUBLIC_KEY_ALGORITHM,
        deviceName: getBrowserDeviceName(),
        // "Remember me" chosen on /login
        rememberMe: readPendingRememberMe(),
      })
      if (!result.success) {
        form.setError("root", {
          type: "server",
          message: result.message || t("form.invalid"),
        })
        return
      }

      clearPendingRememberMe()
      const responseData = result.data as { deviceId?: string } | undefined
      if (responseData?.deviceId) {
        await setStoredDeviceId(responseData.deviceId)
      }

      await startSession()
      toast.success(t("toast.signedIn"))
      router.replace("/dashboard")
      router.refresh()
    } catch (error) {
      form.setError("root", {
        type: "server",
        message: errorMessage(error, t("form.invalid")),
      })
    }
  }

  // An effect event reads the latest form and onSubmit without making them effect
  // dependencies, so the auto-submit runs only when the code or the busy state changes.
  const submitCode = useEffectEvent(() => {
    void form.handleSubmit(onSubmit)()
  })

  useEffect(() => {
    if (
      otpValue.length === OTP_LENGTH &&
      !isVerifying &&
      !isResending &&
      lastSubmittedOtpRef.current !== otpValue
    ) {
      submitCode()
    }
  }, [otpValue, isVerifying, isResending])

  const resendCode = async () => {
    form.clearErrors("root")
    setResendMessage("")
    lastSubmittedOtpRef.current = null
    form.setValue("otp", "")

    try {
      const result = await resendMutation.mutateAsync()
      if (!result.success) {
        form.setError("root", {
          type: "server",
          message: result.message || t("form.invalid"),
        })
        return
      }

      const responseData = result.data as { cooldownSeconds?: unknown } | undefined
      const nextCooldown =
        typeof responseData?.cooldownSeconds === "number"
          ? Math.min(Math.max(responseData.cooldownSeconds, 0), 60)
          : 60
      setCooldownSeconds(nextCooldown)
      setResendMessage(result.message || t("form.sent"))
    } catch (error) {
      form.setError("root", {
        type: "server",
        message: errorMessage(error, t("form.invalid")),
      })
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
        className="login-form"
        noValidate
      >
        <div className="login-form-heading">
          <span className="bg-brand-soft text-brand mb-4 grid size-12 place-items-center rounded-2xl">
            <ShieldCheck className="size-6" aria-hidden="true" />
          </span>
          <h2 className="login-form-title">{t("form.title")}</h2>
          <p className="login-form-subtitle">{t("form.subtitle")}</p>
        </div>

        <div className="login-form-fields">
          <FormField
            control={form.control}
            name="otp"
            render={({ field }) => (
              <FormItem className="login-form-field space-y-2">
                <FormLabel className="login-form-label">
                  {t("form.codeLabel")}
                  <RequiredMark />
                </FormLabel>
                <div className="login-form-control">
                  <FormControl>
                    <Input
                      {...field}
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={OTP_LENGTH}
                      aria-label={t("form.codeLabel")}
                      placeholder="------"
                      disabled={isVerifying}
                      className="login-input otp-code-input"
                      onChange={(event) => {
                        const nextOtp = event.target.value
                          .replace(/\D/g, "")
                          .slice(0, OTP_LENGTH)
                        if (nextOtp !== lastSubmittedOtpRef.current) {
                          lastSubmittedOtpRef.current = null
                        }
                        field.onChange(nextOtp)
                      }}
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {form.formState.errors.root && (
            <p role="alert" className="login-error">
              {form.formState.errors.root.message || t("form.invalid")}
            </p>
          )}
          {resendMessage && (
            <p role="status" className="text-brand mb-3 text-sm">
              {resendMessage}
            </p>
          )}

          <Button
            type="submit"
            disabled={isVerifying || isResending || otpValue.length < OTP_LENGTH}
            className="login-submit"
          >
            {isVerifying && <Loader2 className="mr-2 size-4 animate-spin" />}
            {t("form.submit")}
          </Button>

          <div className="mt-5 text-center text-sm text-muted-foreground">
            <button
              type="button"
              className="otp-resend"
              disabled={cooldownSeconds > 0 || isResending || isVerifying}
              onClick={() => void resendCode()}
            >
              {isResending ? (
                <Loader2 className="mr-1 inline size-4 animate-spin" />
              ) : null}
              {cooldownSeconds > 0
                ? t("form.resendWait", { seconds: cooldownSeconds })
                : t("form.resend")}
            </button>
            <Link href="/login" className="text-brand ml-4 hover:underline">
              {t("form.back")}
            </Link>
          </div>
        </div>
      </form>
    </Form>
  )
}
