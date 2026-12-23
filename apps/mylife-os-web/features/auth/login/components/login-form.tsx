/* eslint-disable no-unused-vars */
"use client"

import Link from "next/link"
import { useState } from "react"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { Input } from "@workspace/ui/components/input"
import { Button } from "@workspace/ui/components/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@workspace/ui/components/form"
import trpc from "@/lib/trpc/client"
import { useLoginForm } from "../hooks/use-login-form"
import { useT } from "next-i18next/client"
import { LOGIN_NS } from "../login.constants"
import { RequiredMark } from "@/components/common/required-mark"

export function UserLoginForm() {
  const { t } = useT(LOGIN_NS)
  const { form, onSubmit, isLoading } = useLoginForm()
  const [showPassword, setShowPassword] = useState(false)
  // Self-registration can be turned off (PUBLIC_REGISTRATION); hide the link then.
  const registration = trpc.app.auth.registrationStatus.useQuery(undefined, { retry: false, staleTime: 60_000 })

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="login-form"
        noValidate
      >
        <div className="login-form-heading">
          <h2 className="login-form-title">{t("form.title")}</h2>
          <p className="login-form-subtitle">{t("form.subtitle")}</p>
        </div>

        <div className="login-form-fields">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem className="login-form-field space-y-2">
                <FormLabel className="login-form-label">
                  {t("form.userLabel")}
                  <RequiredMark />
                </FormLabel>
                <div className="login-form-control">
                  <FormControl>
                    <Input
                      {...field}
                      placeholder={t("form.userPlaceholder")}
                      autoComplete="username"
                      disabled={isLoading}
                      className="login-input"
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem className="login-form-field space-y-2">
                <FormLabel className="login-form-label">
                  {t("form.passLabel")}
                  <RequiredMark />
                </FormLabel>
                <div className="login-form-control">
                  <FormControl>
                    <Input
                      {...field}
                      type={showPassword ? "text" : "password"}
                      placeholder={t("form.passPlaceholder")}
                      autoComplete="current-password"
                      disabled={isLoading}
                      className="login-input login-password-input"
                    />
                  </FormControl>
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? t("form.hidePassword") : t("form.showPassword")
                    }
                    className="login-password-toggle"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {form.formState.errors.root && (
            <p role="alert" className="login-error">
              {form.formState.errors.root.message || t("form.error")}
            </p>
          )}

          <div className="login-form-row">
            {/* Not ticked: signed out when the browser closes or after 12 hours without use. */}
            <FormField
              control={form.control}
              name="rememberMe"
              render={({ field }) => (
                // Controlled, so the server-rendered HTML is already ticked.
                <label className="login-remember" htmlFor="remember-me">
                  <input
                    id="remember-me"
                    type="checkbox"
                    name={field.name}
                    ref={field.ref}
                    checked={field.value ?? true}
                    onChange={(event) => field.onChange(event.target.checked)}
                    onBlur={field.onBlur}
                  />
                  <span>{t("form.keep")}</span>
                </label>
              )}
            />

            <Link href="/reset-password" className="login-forgot">
              {t("form.forgot")}
            </Link>
          </div>

          <Button type="submit" disabled={isLoading} className="login-submit cursor-pointer flex gap-x-1">
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <span className="text-white">
              {t("form.submit")}
            </span>
          </Button>

          <div className="mt-5 text-center text-sm">
            <Link href="/login-email-code" className="login-forgot hover:underline">
              {t("form.emailCode")}
            </Link>
          </div>

          {registration.data?.open && (
            <div className="mt-3 text-center text-sm text-muted-foreground">
              {t("form.noAccount")}{" "}
              <Link href="/register" className="login-forgot hover:underline">
                {t("form.register")}
              </Link>
            </div>
          )}
        </div>
      </form>
    </Form>
  )
}
