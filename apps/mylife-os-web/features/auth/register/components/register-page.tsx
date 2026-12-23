"use client"

import { useT } from "next-i18next/client"
import { Loading } from "@/components/common/loading"
import { AuthShell } from "@/components/layout/auth-shell"
import trpc from "@/lib/trpc/client"
import { REGISTER_NS } from "../register.constants"
import { RegisterClosed } from "./register-closed"
import { RegisterForm } from "./register-form"

export default function RegisterPage() {
  const { t } = useT(REGISTER_NS)
  // The server decides (PUBLIC_REGISTRATION) and checks again on every request.
  const status = trpc.app.auth.registrationStatus.useQuery(undefined, { retry: false, staleTime: 60_000 })

  // "Closed" only when the server says so. If the status call fails, show the form:
  // the register request is refused anyway when registration is closed.
  let content
  if (status.isLoading) content = <Loading />
  else if (status.data && !status.data.open) content = <RegisterClosed />
  else content = <RegisterForm />

  return (
    <AuthShell
      documentTitle={t("page.documentTitle")}
      tagline={t("page.tagline")}
      intro={t("page.intro")}
      languageLabel={t("page.language")}
    >
      {content}
    </AuthShell>
  )
}
