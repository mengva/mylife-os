"use client"

import { Mail, Phone, ShieldCheck } from "lucide-react"
import { useT } from "next-i18next/client"
import { Badge } from "@workspace/ui/components/badge"
import type { Locale } from "@/server/packages/locale/common"
import { NS } from "../profile.constants"
import type { Profile } from "../profile.types"
import { formatLongDate, initialsOf } from "../profile.utils"

export function ProfileSummaryCard({ profile, locale }: { profile: Profile; locale: Locale }) {
  const { t } = useT(NS)
  const englishName = [profile.englishFirstName, profile.englishLastName].filter(Boolean).join(" ")

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card text-card-foreground">
      <div className="h-16 bg-tint" aria-hidden="true" />
      <div className="-mt-10 space-y-4 p-5">
        <div className="flex items-end gap-4">
          {profile.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar}
              alt=""
              className="size-20 rounded-2xl border-4 border-card object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex size-20 items-center justify-center rounded-2xl border-4 border-card bg-primary text-2xl font-semibold text-primary-foreground"
            >
              {initialsOf(profile)}
            </div>
          )}
          <Badge variant="secondary" className="mb-1 gap-1">
            <ShieldCheck className="size-3" />
            {t(`role.${profile.role}`)}
          </Badge>
        </div>

        <div>
          <h2 className="text-lg font-semibold">
            {profile.firstName} {profile.lastName}
          </h2>
          {englishName && <p className="text-sm text-muted-foreground">{englishName}</p>}
          <p className="mt-1 text-xs text-muted-foreground">
            {t("memberSince", { date: formatLongDate(profile.memberSince, locale) })}
          </p>
        </div>

        <dl className="space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex items-center gap-2">
            <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <dt className="sr-only">{t("account.email")}</dt>
            <dd className="truncate">{profile.email}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <dt className="sr-only">{t("account.phone")}</dt>
            <dd>{profile.phone}</dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">{t("account.readOnlyNote")}</p>
      </div>
    </section>
  )
}
