"use client"

import { Coins, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react"
import { useT } from "next-i18next/client"
import { NS } from "../backup.constants"

export function BackupSecurityCard() {
  const { t } = useT(NS)
  const notes = [
    { icon: EyeOff, text: t("security.excluded") },
    { icon: ShieldCheck, text: t("security.ownOnly") },
    { icon: LockKeyhole, text: t("security.notEncrypted") },
    { icon: Coins, text: t("security.amounts") },
  ]

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5 text-card-foreground">
      <h2 className="font-semibold">{t("security.title")}</h2>
      <ul className="space-y-3">
        {notes.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-3 text-sm">
            <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="text-muted-foreground">{text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
