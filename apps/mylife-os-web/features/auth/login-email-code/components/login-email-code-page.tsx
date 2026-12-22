"use client"

import { useT } from "next-i18next/client"
import { AuthShell } from "@/components/layout/auth-shell"
import { LoginEmailCodeForm } from "./login-email-code-form"
import { LOGIN_EMAIL_CODE_NS } from "../login-email-code.constants"

export default function LoginEmailCodePage() {
  const { t } = useT(LOGIN_EMAIL_CODE_NS)

  return (
    <AuthShell
      documentTitle={t("page.documentTitle")}
      tagline={t("page.tagline")}
      intro={t("page.intro")}
      languageLabel={t("page.language")}
    >
      <LoginEmailCodeForm />
    </AuthShell>
  )
}
