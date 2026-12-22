"use client"

import { useT } from "next-i18next/client"
import { AuthShell } from "@/components/layout/auth-shell"
import { ResetPasswordForm } from "./reset-password-form"
import { RESET_PASSWORD_NS } from "../reset-password.constants"

export default function ResetPasswordPage() {
  const { t } = useT(RESET_PASSWORD_NS)

  return (
    <AuthShell
      documentTitle={t("page.documentTitle")}
      tagline={t("page.tagline")}
      intro={t("page.intro")}
      languageLabel={t("page.language")}
    >
      <ResetPasswordForm />
    </AuthShell>
  )
}
