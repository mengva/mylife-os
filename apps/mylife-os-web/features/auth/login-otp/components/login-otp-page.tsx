"use client"

import { useT } from "next-i18next/client"
import { AuthShell } from "@/components/layout/auth-shell"
import { LoginOtpForm } from "./login-otp-form"
import { LOGIN_OTP_NS } from "../login-otp.constants"

export default function LoginOtpPage() {
  const { t } = useT(LOGIN_OTP_NS)

  return (
    <AuthShell
      documentTitle={t("page.documentTitle")}
      tagline={t("page.tagline")}
      intro={t("page.intro")}
    >
      <LoginOtpForm />
    </AuthShell>
  )
}
