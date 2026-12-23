"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { Loader2, Mail, MailCheck } from "lucide-react"
import { useT } from "next-i18next/client"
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
import { OtpCodeInput } from "@/components/common/otp-code-input"
import { useLoginEmailCode } from "../hooks/use-login-email-code"
import { LOGIN_EMAIL_CODE_NS, OTP_LENGTH } from "../login-email-code.constants"
import { RequiredMark } from "@/components/common/required-mark"

export function LoginEmailCodeForm() {
  const { t } = useT(LOGIN_EMAIL_CODE_NS)
  const {
    step,
    email,
    emailForm,
    codeForm,
    statusMessage,
    rememberMe,
    setRememberMe,
    cooldownSeconds,
    isSending,
    isResending,
    isSigningIn,
    sendCode,
    resendCode,
    signIn,
    changeEmail,
  } = useLoginEmailCode()

  // Submit automatically once all digits are entered (once per value).
  const code = codeForm.watch("code")
  const lastSubmittedRef = useRef<string | null>(null)
  useEffect(() => {
    if (step !== "code") return
    if (code.length !== OTP_LENGTH) {
      lastSubmittedRef.current = null
      return
    }
    if (isSigningIn || isResending || lastSubmittedRef.current === code) return
    lastSubmittedRef.current = code
    void codeForm.handleSubmit(signIn)()
  }, [code, step, isSigningIn, isResending, codeForm, signIn])

  if (step === "email") {
    return (
      <Form {...emailForm}>
        <form onSubmit={emailForm.handleSubmit(sendCode)} className="login-form" noValidate>
          <div className="login-form-heading">
            <span className="bg-brand-soft text-brand mb-4 grid size-12 place-items-center rounded-2xl">
              <Mail className="size-6" aria-hidden="true" />
            </span>
            <h2 className="login-form-title">{t("email.title")}</h2>
            <p className="login-form-subtitle">{t("email.subtitle")}</p>
          </div>

          <div className="login-form-fields">
            <FormField
              control={emailForm.control}
              name="email"
              render={({ field }) => (
                <FormItem className="login-form-field space-y-2">
                  <FormLabel className="login-form-label">
                    {t("email.label")}
                    <RequiredMark />
                  </FormLabel>
                  <div className="login-form-control">
                    <FormControl>
                      <Input
                        {...field}
                        type="email"
                        autoComplete="email"
                        placeholder={t("email.placeholder")}
                        disabled={isSending}
                        className="login-input"
                      />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {emailForm.formState.errors.root && (
              <p role="alert" className="login-error">
                {emailForm.formState.errors.root.message}
              </p>
            )}

            {/* Not ticked: signed out when the browser closes or after 12 hours without use. */}
            <div className="login-form-row">
              <label className="login-remember" htmlFor="email-code-remember-me">
                <input
                  id="email-code-remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span>{t("email.keep")}</span>
              </label>
            </div>

            <Button type="submit" disabled={isSending} className="login-submit">
              {isSending && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />}
              {t("email.submit")}
            </Button>

            <div className="mt-5 text-center text-sm text-muted-foreground">
              <Link href="/login" className="text-brand hover:underline">
                {t("email.usePassword")}
              </Link>
            </div>
          </div>
        </form>
      </Form>
    )
  }

  return (
    <Form {...codeForm}>
      <form onSubmit={codeForm.handleSubmit(signIn)} className="login-form" noValidate>
        <div className="login-form-heading">
          <span className="bg-brand-soft text-brand mb-4 grid size-12 place-items-center rounded-2xl">
            <MailCheck className="size-6" aria-hidden="true" />
          </span>
          <h2 className="login-form-title">{t("code.title")}</h2>
          <p className="login-form-subtitle">
            {t("code.subtitle")}{" "}
            <b className="text-foreground break-all">{email}</b>
          </p>
        </div>

        <div className="login-form-fields">
          <FormField
            control={codeForm.control}
            name="code"
            render={({ field }) => (
              <FormItem className="login-form-field space-y-2">
                <FormLabel className="login-form-label">
                  {t("code.label")}
                  <RequiredMark />
                </FormLabel>
                <FormControl>
                  <OtpCodeInput
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onValueChange={field.onChange}
                    length={OTP_LENGTH}
                    aria-label={t("code.label")}
                    disabled={isSigningIn}
                    autoFocus
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {codeForm.formState.errors.root && (
            <p role="alert" className="login-error">
              {codeForm.formState.errors.root.message}
            </p>
          )}
          {statusMessage && (
            <p role="status" className="text-brand mb-3 text-sm">
              {statusMessage}
            </p>
          )}

          <Button
            type="submit"
            disabled={isSigningIn || isResending || code.length < OTP_LENGTH}
            className="login-submit"
          >
            {isSigningIn && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />}
            {t("code.submit")}
          </Button>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <button
              type="button"
              className="otp-resend"
              disabled={cooldownSeconds > 0 || isResending || isSigningIn}
              onClick={() => void resendCode()}
            >
              {isResending && <Loader2 className="mr-1 inline size-4 animate-spin" aria-hidden="true" />}
              {cooldownSeconds > 0
                ? t("code.resendWait", { seconds: cooldownSeconds })
                : t("code.resend")}
            </button>
            <button type="button" className="otp-resend" onClick={changeEmail}>
              {t("code.changeEmail")}
            </button>
          </div>
        </div>
      </form>
    </Form>
  )
}
