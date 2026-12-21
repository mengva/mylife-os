/* eslint-disable no-unused-vars */
"use client"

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
import { useLoginForm } from "../../hooks/use-login-form"

type Language = "lo" | "en"

const copy = {
  lo: {
    title: "ເຂົ້າສູ່ລະບົບ",
    subtitle: "ຍິນດີຕ້ອນຮັບກັບມາ. ກະລຸນາປ້ອນຂໍ້ມູນເພື່ອສືບຕໍ່.",
    userLabel: "ອີເມວ",
    userPlaceholder: "you@example.com",
    passLabel: "ລະຫັດຜ່ານ",
    passPlaceholder: "ປ້ອນລະຫັດຜ່ານ",
    keep: "ຢູ່ໃນລະບົບຕໍ່ໄປ",
    forgot: "ລືມລະຫັດຜ່ານ?",
    submit: "ເຂົ້າສູ່ລະບົບ",
    error: "ກະລຸນາກວດອີເມວ ແລະ ລະຫັດຜ່ານ ແລ້ວລອງອີກຄັ້ງ.",
    showPassword: "ແສງລະຫັດຜ່ານ",
    hidePassword: "ປິດລະຫັດຜ່ານ",
  },
  en: {
    title: "Sign in",
    subtitle: "Welcome back. Enter your details to continue.",
    userLabel: "Email",
    userPlaceholder: "you@example.com",
    passLabel: "Password",
    passPlaceholder: "Your password",
    keep: "Keep me signed in",
    forgot: "Forgot password?",
    submit: "Sign in",
    error: "We couldn’t sign you in. Check your details and try again.",
    showPassword: "Show password",
    hidePassword: "Hide password",
  },
} satisfies Record<Language, Record<string, string>>

export function UserLoginForm({ language }: { language: Language }) {
  const text = copy[language]
  const { form, onSubmit, isLoading } = useLoginForm(language)
  const [showPassword, setShowPassword] = useState(false)

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="login-form"
        noValidate
      >
        <div className="login-form-heading">
          <h2 className="login-form-title">{text.title}</h2>
          <p className="login-form-subtitle">{text.subtitle}</p>
        </div>

        <div className="login-form-fields">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem className="login-form-field space-y-2">
                <FormLabel className="login-form-label">
                  {text.userLabel}
                </FormLabel>
                <div className="login-form-control">
                  <FormControl>
                    <Input
                      {...field}
                      placeholder={text.userPlaceholder}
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
                  {text.passLabel}
                </FormLabel>
                <div className="login-form-control">
                  <FormControl>
                    <Input
                      {...field}
                      type={showPassword ? "text" : "password"}
                      placeholder={text.passPlaceholder}
                      autoComplete="current-password"
                      disabled={isLoading}
                      className="login-input login-password-input"
                    />
                  </FormControl>
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? text.hidePassword : text.showPassword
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
              {form.formState.errors.root.message || text.error}
            </p>
          )}

          <div className="login-form-row">
            <label className="login-remember" htmlFor="remember-me">
              <input id="remember-me" type="checkbox" defaultChecked />
              <span>{text.keep}</span>
            </label>

            <a href="#" className="login-forgot">
              {text.forgot}
            </a>
          </div>

          <Button type="submit" disabled={isLoading} className="login-submit cursor-pointer flex gap-x-1">
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <span className="text-white">
              {text.submit}
            </span>
          </Button>
        </div>
      </form>
    </Form>
  )
}
