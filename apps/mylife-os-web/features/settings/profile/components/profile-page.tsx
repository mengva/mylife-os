"use client"

import { useT } from "next-i18next/client"
import { Loading } from "@/components/common/loading"
import type { Locale } from "@/server/packages/locale/common"
import { useProfile } from "../hooks/use-profile"
import { NS } from "../profile.constants"
import { ProfileForm } from "./profile-form"
import { ProfileSecurityCard } from "./profile-security-card"
import { ProfileSummaryCard } from "./profile-summary-card"

export default function ProfilePage() {
  const { t, i18n } = useT(NS)
  const locale: Locale = i18n.language?.startsWith("lo") ? "lo" : "en"
  const { overview, loading, error, saving, update } = useProfile()

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </header>

      {loading ? (
        <Loading />
      ) : error || !overview ? (
        <p className="rounded-2xl border border-border bg-card p-10 text-center text-destructive">{t("error.load")}</p>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <div className="space-y-5">
            <ProfileSummaryCard profile={overview.profile} locale={locale} />
            <ProfileSecurityCard security={overview.security} locale={locale} />
          </div>
          <ProfileForm profile={overview.profile} locale={locale} saving={saving} onSave={update} />
        </div>
      )}
    </div>
  )
}
