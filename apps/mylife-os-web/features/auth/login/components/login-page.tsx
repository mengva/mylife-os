"use client"

import { useT } from "next-i18next/client"
import { AuthShell } from "@/components/layout/auth-shell"
import { GreetingPopup } from "@/features/dashboard/greetings"
import { UserLoginForm } from "./login-form"
import { LOGIN_NS } from "../login.constants"

export default function SignInPage() {
  const { t } = useT(LOGIN_NS)

  return (
    <AuthShell
      documentTitle={t("page.documentTitle")}
      tagline={t("page.tagline")}
      intro={t("page.intro")}
    >
      <UserLoginForm />
      <GreetingPopup />
    </AuthShell>
  )
}
