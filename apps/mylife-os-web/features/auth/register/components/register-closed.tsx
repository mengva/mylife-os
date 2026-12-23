"use client"

import Link from "next/link"
import { LogIn, UserX } from "lucide-react"
import { useT } from "next-i18next/client"
import { REGISTER_NS } from "../register.constants"

/** Shown when self-registration is turned off: only an administrator can create accounts. */
export function RegisterClosed() {
  const { t } = useT(REGISTER_NS)

  return (
    <div className="login-form text-center" role="status">
      <span className="bg-brand-soft text-brand mx-auto mb-4 grid size-16 place-items-center rounded-full">
        <UserX className="size-8" aria-hidden="true" />
      </span>
      <h2 className="login-form-title">{t("closed.title")}</h2>
      <p className="login-form-subtitle">{t("closed.description")}</p>
      <Link href="/login" className="login-submit mt-6 inline-flex items-center justify-center hover:no-underline">
        <LogIn className="mr-2 size-4" aria-hidden="true" />
        {t("closed.signIn")}
      </Link>
    </div>
  )
}
