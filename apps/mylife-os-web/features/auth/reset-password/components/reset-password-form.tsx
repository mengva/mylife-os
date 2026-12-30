"use client"

import { useState } from "react"
import Link from "next/link"
import { Check, Eye, EyeOff, KeyRound, Loader2, LogIn, Send } from "lucide-react"
import { useT } from "next-i18next/client"
import type { ControllerRenderProps } from "react-hook-form"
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
import type { ZodValidationClientResetPassword } from "@workspace/shared/schema/auth"
import { OtpCodeInput } from "@/components/common/otp-code-input"
import { useResetPasswordForm } from "../hooks/use-reset-password-form"
import { OTP_LENGTH, RESET_PASSWORD_NS } from "../reset-password.constants"
import { PasswordStrength } from "@/components/common/password-strength"
import { RequiredMark } from "@/components/common/required-mark"

type PasswordFieldName = "password" | "confirmPassword"

function PasswordInput({
  field,
  disabled,
}: {
  field: ControllerRenderProps<ZodValidationClientResetPassword, PasswordFieldName>
  disabled: boolean
}) {
  const { t } = useT(RESET_PASSWORD_NS)
  const [visible, setVisible] = useState(false)

  return (
    <div className="login-form-control">
      <FormControl>
        <Input
          {...field}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          disabled={disabled}
          className="login-input login-password-input"
        />
      </FormControl>
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? t("reset.hidePassword") : t("reset.showPassword")}
        className="login-password-toggle"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )
}

export function ResetPasswordForm() {
  const { t } = useT(RESET_PASSWORD_NS)
  const {
    step,
    email,
    emailForm,
    resetForm,
    statusMessage,
    cooldownSeconds,
    isSending,
    isResending,
    isResetting,
    sendCode,
    resendCode,
    resetPassword,
    changeEmail,
  } = useResetPasswordForm()

  if (step === "done") {
    return (
      <div className="login-form text-center" role="status">
        <span className="bg-brand-soft text-brand mx-auto mb-4 grid size-16 place-items-center rounded-full">
          <Check className="size-8" aria-hidden="true" />
        </span>
        <h2 className="login-form-title">{t("done.title")}</h2>
        <p className="login-form-subtitle">{t("done.subtitle")}</p>
        <Link
          href="/login"
          className="login-submit mt-6 inline-flex items-center justify-center hover:no-underline"
        >
          <LogIn className="mr-2 size-4" aria-hidden="true" />
          {t("done.signIn")}
        </Link>
      </div>
    )
  }

  if (step === "email") {
    return (
      <Form {...emailForm}>
        <form onSubmit={emailForm.handleSubmit(sendCode)} className="login-form" noValidate>
          <div className="login-form-heading">
            <span className="bg-brand-soft text-brand mb-4 grid size-12 place-items-center rounded-2xl">
              <KeyRound className="size-6" aria-hidden="true" />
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

            <Button type="submit" disabled={isSending} className="login-submit">
              {isSending ? (
                <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="mr-2 size-4" aria-hidden="true" />
              )}
              {t("email.submit")}
            </Button>

            <div className="mt-5 text-center text-sm text-muted-foreground">
              <Link href="/login" className="text-brand hover:underline">
                {t("backToSignIn")}
              </Link>
            </div>
          </div>
        </form>
      </Form>
    )
  }

  const password = resetForm.watch("password")
  const code = resetForm.watch("code")

  return (
    <Form {...resetForm}>
      <form onSubmit={resetForm.handleSubmit(resetPassword)} className="login-form" noValidate>
        <div className="login-form-heading">
          <span className="bg-brand-soft text-brand mb-4 grid size-12 place-items-center rounded-2xl">
            <KeyRound className="size-6" aria-hidden="true" />
          </span>
          <h2 className="login-form-title">{t("reset.title")}</h2>
          <p className="login-form-subtitle">
            {t("reset.subtitle")}{" "}
            <b className="text-foreground break-all">{email}</b>
          </p>
        </div>

        <div className="login-form-fields">
          <FormField
            control={resetForm.control}
            name="code"
            render={({ field }) => (
              <FormItem className="login-form-field space-y-2">
                <FormLabel className="login-form-label">
                  {t("reset.codeLabel")}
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
                    aria-label={t("reset.codeLabel")}
                    disabled={isResetting}
                    autoFocus
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={resetForm.control}
            name="password"
            render={({ field }) => (
              <FormItem className="login-form-field space-y-2">
                <FormLabel className="login-form-label">
                  {t("reset.passwordLabel")}
                  <RequiredMark />
                </FormLabel>
                <PasswordInput field={field} disabled={isResetting} />
                <FormMessage />
                <PasswordStrength value={password} />
              </FormItem>
            )}
          />

          <FormField
            control={resetForm.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem className="login-form-field space-y-2">
                <FormLabel className="login-form-label">
                  {t("reset.confirmLabel")}
                  <RequiredMark />
                </FormLabel>
                <PasswordInput field={field} disabled={isResetting} />
                <FormMessage />
              </FormItem>
            )}
          />

          {resetForm.formState.errors.root && (
            <p role="alert" className="login-error">
              {resetForm.formState.errors.root.message}
            </p>
          )}
          {statusMessage && (
            <p role="status" className="text-brand mb-3 text-sm">
              {statusMessage}
            </p>
          )}

          <Button
            type="submit"
            disabled={isResetting || isResending || code.length < OTP_LENGTH}
            className="login-submit"
          >
            {isResetting && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />}
            {t("reset.submit")}
          </Button>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <button
              type="button"
              className="otp-resend"
              disabled={cooldownSeconds > 0 || isResending || isResetting}
              onClick={() => void resendCode()}
            >
              {isResending && <Loader2 className="mr-1 inline size-4 animate-spin" aria-hidden="true" />}
              {cooldownSeconds > 0
                ? t("reset.resendWait", { seconds: cooldownSeconds })
                : t("reset.resend")}
            </button>
            <button type="button" className="otp-resend" onClick={changeEmail}>
              {t("reset.changeEmail")}
            </button>
            <Link href="/login" className="text-brand hover:underline">
              {t("backToSignIn")}
            </Link>
          </div>
        </div>
      </form>
    </Form>
  )
}
