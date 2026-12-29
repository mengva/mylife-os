"use client"

import { useT } from "next-i18next/client"
import { LoadError } from "@/components/common/load-error"
import { Loading } from "@/components/common/loading"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useProfile } from "../hooks/use-profile"
import { useProfileDevices } from "../hooks/use-profile-devices"
import { NS } from "../profile.constants"
import { ProfileDevicesCard } from "./profile-devices-card"
import { ProfileForm } from "./profile-form"
import { ProfileSecurityCard } from "./profile-security-card"
import { ProfileSummaryCard } from "./profile-summary-card"

export default function ProfilePage() {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const { overview, loading, error, refetch, saving, update } = useProfile()
  const devices = useProfileDevices()

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </header>

      {loading ? (
        <Loading />
      ) : error || !overview ? (
        <LoadError message={t("error.load")} onRetry={() => void refetch()} className="p-10" />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <div className="space-y-5">
            <ProfileSummaryCard profile={overview.profile} locale={locale} />
            <ProfileSecurityCard security={overview.security} locale={locale} />
            <ProfileDevicesCard devices={devices} locale={locale} />
          </div>
          <ProfileForm profile={overview.profile} locale={locale} saving={saving} onSave={update} />
        </div>
      )}
    </div>
  )
}
