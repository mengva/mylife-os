"use client"

import { useState } from "react"
import { Clock, KeyRound, MonitorSmartphone } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import type { Locale } from "@workspace/shared/locale/common"
import { NS } from "../profile.constants"
import type { ProfileSecurity } from "../profile.types"
import { formatDateTime } from "../profile.utils"
import { ChangePasswordDialog } from "./change-password-dialog"

function Row({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-tint text-primary" aria-hidden="true">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="truncate text-sm font-medium">{value}</dd>
      </div>
    </div>
  )
}

export function ProfileSecurityCard({ security, locale }: { security: ProfileSecurity; locale: Locale }) {
  const { t } = useT(NS)
  const [changing, setChanging] = useState(false)

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5 text-card-foreground">
      <h2 className="font-semibold">{t("security.title")}</h2>
      <dl className="space-y-3">
        <Row icon={KeyRound} label={t("security.activeSessions")} value={String(security.activeSessions)} />
        <Row icon={MonitorSmartphone} label={t("security.trustedDevices")} value={String(security.trustedDevices)} />
        <Row
          icon={Clock}
          label={t("security.lastSignIn")}
          value={security.lastSignInAt ? formatDateTime(security.lastSignInAt, locale) : t("security.never")}
        />
      </dl>
      <Button type="button" variant="outline" size="sm" onClick={() => setChanging(true)}>
        <KeyRound className="size-4" aria-hidden="true" />
        {t("password.title")}
      </Button>
      <ChangePasswordDialog open={changing} onOpenChange={setChanging} />
    </section>
  )
}
