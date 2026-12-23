"use client"

import Link from "next/link"
import { ShieldAlert } from "lucide-react"
import { useT } from "next-i18next/client"
import { buttonVariants } from "@workspace/ui/components/button"
import { NS } from "../users.constants"

/** Shown to roles without permission to read users. */
export function UsersForbidden() {
  const { t } = useT(NS)

  return (
    <section className="mx-auto mt-10 max-w-md rounded-2xl border border-border bg-card p-8 text-center text-card-foreground">
      <ShieldAlert className="mx-auto size-10 text-destructive" aria-hidden="true" />
      <h1 className="mt-4 text-xl font-semibold">{t("forbidden.title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("forbidden.description")}</p>
      <Link href="/dashboard" className={`${buttonVariants()} mt-6`}>
        {t("forbidden.back")}
      </Link>
    </section>
  )
}
