"use client"

import { UserRound, Settings, Shield, Calendar } from "lucide-react"
import { useT } from "next-i18next/client"

export default function SettingsProfilePage() {
  const { t } = useT("app/layout/translation.sidebar")

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.personalProfile")}</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-lg border border-border bg-surface p-4">
          <UserRound className="size-6 mb-3 text-brand" />
          <h3>{t("general.profileInformation")}</h3>
          <p className="text-sm text-muted-foreground">{t("general.name")}: Mengva Chuport</p>
          <p className="text-sm text-muted-foreground">{t("general.email")}: mengva@example.com</p>
          <p className="text-sm text-muted-foreground">{t("general.memberSince")}: January 2024</p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <Settings className="size-6 mb-3 text-brand" />
          <h3>{t("general.securitySettings")}</h3>
          <p className="text-sm text-muted-foreground">{t("general.changePassword")}</p>
          <p className="text-sm text-muted-foreground">{t("general.twoFactorAuth")}: Disabled</p>
          <p className="text-sm text-muted-foreground">{t("general.loginHistory")}: Active</p>
        </div>
      </div>
      <div className="mt-6 pt-6 border-t border-border">
        <h3 className="font-medium mb-4">{t("general.accountActivity")}</h3>
        <div className="space-y-3">
          <Calendar className="size-4 mr-2 text-muted-foreground" /> {/* Last login */}
          <span>{t("general.lastLogin")}: Yesterday</span>
          <Calendar className="size-4 mr-2 text-muted-foreground" /> {/* Password changed */}
          <span>{t("general.passwordChanged")}: 3 days ago</span>
        </div>
      </div>
    </div>
  )
}