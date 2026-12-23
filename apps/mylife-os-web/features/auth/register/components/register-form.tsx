"use client"

import { useState } from "react"
import Link from "next/link"
import { Eye, EyeOff, Loader2, MailCheck, Send, UserPlus } from "lucide-react"
import { useT } from "next-i18next/client"
import type { ControllerRenderProps } from "react-hook-form"
import { Button } from "@workspace/ui/components/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import type { ZodValidationRegisterInput } from "@/server/packages/schema/auth"
import { OtpCodeInput } from "@/components/common/otp-code-input"
import { useRegisterForm } from "../hooks/use-register-form"
import { OTP_LENGTH, REGISTER_NS } from "../register.constants"
import { RequiredMark } from "@/components/common/required-mark"

type PasswordFieldName = "password" | "confirmPassword"

function PasswordInput({
  field,
  disabled,
}: {
  field: ControllerRenderProps<ZodValidationRegisterInput, PasswordFieldName>
  disabled: boolean
}) {
  const { t } = useT(REGISTER_NS)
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
        aria-label={visible ? t("details.hidePassword") : t("details.showPassword")}
        className="login-password-toggle"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )
}

type TextFieldName = "firstName" | "lastName" | "email" | "phone"

const TEXT_FIELDS: Record<TextFieldName, { type: string; autoComplete: string; inputMode?: "email" | "tel" }> = {
  firstName: { type: "text", autoComplete: "given-name" },
  lastName: { type: "text", autoComplete: "family-name" },
  email: { type: "email", autoComplete: "email", inputMode: "email" },
  phone: { type: "tel", autoComplete: "tel", inputMode: "tel" },
}

export function RegisterForm() {
  const { t } = useT(REGISTER_NS)
  const {
    step,
    email,
    detailsForm,
    codeForm,
    statusMessage,
    rememberMe,
    setRememberMe,
    cooldownSeconds,
    isSending,
    isResending,
    isVerifying,
    sendCode,
    resendCode,
    verify,
    changeDetails,
  } = useRegisterForm()

  const signInLink = (
    <div className="mt-5 text-center text-sm text-muted-foreground">
      {t("haveAccount")}{" "}
      <Link href="/login" className="text-brand hover:underline">
        {t("signIn")}
      </Link>
    </div>
  )

  if (step === "details") {
    const textField = (name: TextFieldName, hint?: string) => (
      <FormField
        control={detailsForm.control}
        name={name}
        render={({ field }) => (
          <FormItem className="login-form-field space-y-2">
            <FormLabel className="login-form-label">
              {t(`details.${name}`)}
              <RequiredMark />
            </FormLabel>
            <div className="login-form-control">
              <FormControl>
                <Input
                  {...field}
                  {...TEXT_FIELDS[name]}
                  placeholder={t(`details.${name}Placeholder`)}
                  disabled={isSending}
                  className="login-input"
                />
              </FormControl>
            </div>
            {hint && <FormDescription>{hint}</FormDescription>}
            <FormMessage />
          </FormItem>
        )}
      />
    )

    const passwordField = (name: PasswordFieldName) => (
      <FormField
        control={detailsForm.control}
        name={name}
        render={({ field }) => (
          <FormItem className="login-form-field space-y-2">
            <FormLabel className="login-form-label">
              {t(`details.${name}`)}
              <RequiredMark />
            </FormLabel>
            <PasswordInput field={field} disabled={isSending} />
            <FormMessage />
          </FormItem>
        )}
      />
    )

    return (
      <Form {...detailsForm}>
        <form onSubmit={detailsForm.handleSubmit(sendCode)} className="login-form" noValidate>
          <div className="login-form-heading">
            <span className="bg-brand-soft text-brand mb-4 grid size-12 place-items-center rounded-2xl">
              <UserPlus className="size-6" aria-hidden="true" />
            </span>
            <h2 className="login-form-title">{t("details.title")}</h2>
            <p className="login-form-subtitle">{t("details.subtitle")}</p>
          </div>

          <div className="login-form-fields">
            <div className="grid gap-x-4 sm:grid-cols-2">
              {textField("firstName")}
              {textField("lastName")}
            </div>
            {textField("email")}
            {textField("phone", t("details.phoneHint"))}
            <div className="grid gap-x-4 sm:grid-cols-2">
              {passwordField("password")}
              {passwordField("confirmPassword")}
            </div>
            <p className="mb-3 text-xs text-muted-foreground">{t("details.passwordHint")}</p>

            {detailsForm.formState.errors.root && (
              <p role="alert" className="login-error">
                {detailsForm.formState.errors.root.message}
              </p>
            )}

            {/* Not ticked: signed out when the browser closes or after 12 hours without use. */}
            <div className="login-form-row">
              <label className="login-remember" htmlFor="register-remember-me">
                <input
                  id="register-remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  disabled={isSending}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span>{t("details.keep")}</span>
              </label>
            </div>

            <Button type="submit" disabled={isSending} className="login-submit">
              {isSending ? (
                <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="mr-2 size-4" aria-hidden="true" />
              )}
              {t("details.submit")}
            </Button>

            {signInLink}
          </div>
        </form>
      </Form>
    )
  }

  const code = codeForm.watch("code")

  return (
    <Form {...codeForm}>
      <form onSubmit={codeForm.handleSubmit(verify)} className="login-form" noValidate>
        <div className="login-form-heading">
          <span className="bg-brand-soft text-brand mb-4 grid size-12 place-items-center rounded-2xl">
            <MailCheck className="size-6" aria-hidden="true" />
          </span>
          <h2 className="login-form-title">{t("code.title")}</h2>
          <p className="login-form-subtitle">
            {t("code.subtitle")} <b className="text-foreground break-all">{email}</b>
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
                    disabled={isVerifying}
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
            disabled={isVerifying || isResending || code.length < OTP_LENGTH}
            className="login-submit"
          >
            {isVerifying && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />}
            {t("code.submit")}
          </Button>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <button
              type="button"
              className="otp-resend"
              disabled={cooldownSeconds > 0 || isResending || isVerifying}
              onClick={() => void resendCode()}
            >
              {isResending && <Loader2 className="mr-1 inline size-4 animate-spin" aria-hidden="true" />}
              {cooldownSeconds > 0 ? t("code.resendWait", { seconds: cooldownSeconds }) : t("code.resend")}
            </button>
            <button type="button" className="otp-resend" onClick={changeDetails}>
              {t("code.changeDetails")}
            </button>
          </div>
        </div>
      </form>
    </Form>
  )
}
