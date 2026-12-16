/* eslint-disable no-unused-vars */
"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Loader2, ShieldCheck } from "lucide-react"
import { zodResolver } from "@hookform/resolvers/zod"
import { TRPCClientError } from "@trpc/client"
import { useT } from "next-i18next/client"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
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
import trpc from "@/app/trpc/client"
import {
  getBrowserDeviceName,
  getOrCreateDeviceKeyPair,
  PUBLIC_KEY_ALGORITHM,
  setStoredDeviceId,
} from "@/app/utils/device-crypto"
import { zodValidationVerifyOtp } from "@/server/packages/schema/auth/auth.validate"

type Language = "lo" | "en"

const copy = {
  en: {
    title: "Verify your device",
    subtitle: "Enter the 6-digit code sent to your email to continue.",
    codeLabel: "6-digit verification code",
    submit: "Verify and continue",
    resend: "Resend code",
    resendWait: "Resend in",
    back: "Back to sign in",
    invalid: "Please enter the 6-digit code from your email.",
    sent: "A new verification code has been sent.",
    deviceSecurityUnavailable: "This browser cannot access secure device storage. Enable site storage and try again.",
  },
  lo: {
    title: "ຢືນຢັນອຸປະກອນ",
    subtitle: "ປ້ອນລະຫັດ 6 ຕົວເລກທີ່ສົ່ງໄປອີເມວເພື່ອສືບຕໍ່.",
    codeLabel: "ລະຫັດຢືນຢັນ 6 ຕົວເລກ",
    submit: "ຢືນຢັນ ແລະ ສືບຕໍ່",
    resend: "ສົ່ງລະຫັດອີກຄັ້ງ",
    resendWait: "ສົ່ງອີກຄັ້ງໃນ",
    back: "ກັບໄປໜ້າເຂົ້າລະບົບ",
    invalid: "ກະລຸນາປ້ອນລະຫັດ 6 ຕົວເລກຈາກອີເມວ.",
    sent: "ສົ່ງລະຫັດຢືນຢັນໃໝ່ແລ້ວ.",
    deviceSecurityUnavailable: "ບຣາວເຊີນີ້ເຂົ້າເຖິງບ່ອນເກັບຂໍ້ມູນອຸປະກອນແບບປອດໄພບໍ່ໄດ້. ກະລຸນາເປີດ site storage ແລ້ວລອງໃໝ່.",
  },
} satisfies Record<Language, Record<string, string>>

const errorMessage = (error: unknown, fallback: string) => {
  if (error instanceof TRPCClientError || error instanceof Error) {
    return error.message || fallback
  }
  return fallback
}

const OTP_RESEND_COOLDOWN_SECONDS = 60
const OTP_LENGTH = 6

export function LoginOtpForm() {
  const { i18n } = useT("translation")
  const language: Language = i18n.language?.startsWith("lo") ? "lo" : "en"
  const text = copy[language]
  const router = useRouter()
  const utils = trpc.useUtils()
  const [cooldownSeconds, setCooldownSeconds] = useState(OTP_RESEND_COOLDOWN_SECONDS)
  const [resendMessage, setResendMessage] = useState("")
  const lastSubmittedOtpRef = useRef<string | null>(null)

  const verifyMutation = trpc.app.auth.verifyOtp.useMutation()
  const resendMutation = trpc.app.auth.resendOtp.useMutation()
  const form = useForm<{ otp: string }>({
    resolver: zodResolver(zodValidationVerifyOtp.pick({ otp: true })),
    defaultValues: { otp: "" },
  })

  const otpValue = form.watch("otp")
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
          message: text.deviceSecurityUnavailable,
        })
        return
      }

      const result = await verifyMutation.mutateAsync({
        otp: values.otp,
        publicKey: deviceRecord.publicKeySpki,
        publicKeyAlgorithm: PUBLIC_KEY_ALGORITHM,
        deviceName: getBrowserDeviceName(),
      })
      if (!result.success) {
        form.setError("root", {
          type: "server",
          message: result.message || text.invalid,
        })
        return
      }

      const responseData = result.data as { deviceId?: string } | undefined
      if (responseData?.deviceId) {
        await setStoredDeviceId(responseData.deviceId)
      }

      await utils.app.auth.getSession.invalidate()
      toast.success(
        language === "lo" ? "ເຂົ້າລະບົບສຳເລັດແລ້ວ" : "Signed in successfully."
      )
      router.replace("/dashboard")
      router.refresh()
    } catch (error) {
      form.setError("root", {
        type: "server",
        message: errorMessage(error, text.invalid),
      })
    }
  }

  useEffect(() => {
    if (
      otpValue.length === OTP_LENGTH &&
      !isVerifying &&
      !isResending &&
      lastSubmittedOtpRef.current !== otpValue
    ) {
      void form.handleSubmit(onSubmit)()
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
          message: result.message || text.invalid,
        })
        return
      }

      const responseData = result.data as { cooldownSeconds?: unknown } | undefined
      const nextCooldown =
        typeof responseData?.cooldownSeconds === "number"
          ? Math.min(Math.max(responseData.cooldownSeconds, 0), 60)
          : 60
      setCooldownSeconds(nextCooldown)
      setResendMessage(result.message || text.sent)
    } catch (error) {
      form.setError("root", {
        type: "server",
        message: errorMessage(error, text.invalid),
      })
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="login-form"
        noValidate
      >
        <div className="login-form-heading">
          <span className="bg-brand-soft text-brand mb-4 grid size-12 place-items-center rounded-2xl">
            <ShieldCheck className="size-6" aria-hidden="true" />
          </span>
          <h2 className="login-form-title">{text.title}</h2>
          <p className="login-form-subtitle">{text.subtitle}</p>
        </div>

        <div className="login-form-fields">
          <FormField
            control={form.control}
            name="otp"
            render={({ field }) => (
              <FormItem className="login-form-field space-y-2">
                <FormLabel className="login-form-label">
                  {text.codeLabel}
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={OTP_LENGTH}
                    aria-label={text.codeLabel}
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
                <FormMessage />
              </FormItem>
            )}
          />

          {form.formState.errors.root && (
            <p role="alert" className="login-error">
              {form.formState.errors.root.message || text.invalid}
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
            {text.submit}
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
                ? `${text.resendWait} ${cooldownSeconds}s`
                : text.resend}
            </button>
            <Link href="/login" className="text-brand ml-4 hover:underline">
              {text.back}
            </Link>
          </div>
        </div>
      </form>
    </Form>
  )
}
