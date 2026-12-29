"use client"

import { useState } from "react"
import { Monitor, Smartphone } from "lucide-react"
import { useT } from "next-i18next/client"
import type { Locale } from "@workspace/shared/locale/common"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { LoadError } from "@/components/common/load-error"
import { Loading } from "@/components/common/loading"
import type { useProfileDevices } from "../hooks/use-profile-devices"
import { NS } from "../profile.constants"
import type { ProfileDevice } from "../profile.types"
import { formatDateTime, isPhone } from "../profile.utils"

interface Props {
  devices: ReturnType<typeof useProfileDevices>
  locale: Locale
}

/** Devices that can sign in without a code. The one in use has no button: signing out does that. */
export function ProfileDevicesCard({ devices, locale }: Props) {
  const { t } = useT(NS)
  const [selected, setSelected] = useState<ProfileDevice | null>(null)
  const [confirming, setConfirming] = useState(false)

  const nameOf = ({ browser, system }: ProfileDevice) =>
    browser && system ? t("devices.name", { browser, system }) : (browser ?? system ?? t("devices.unknown"))
  const lastUsedOf = ({ lastUsedAt }: ProfileDevice) =>
    lastUsedAt ? t("devices.lastUsed", { date: formatDateTime(lastUsedAt, locale) }) : t("devices.neverUsed")

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5 text-card-foreground">
      <div className="space-y-1">
        <h2 className="font-semibold">{t("devices.title")}</h2>
        <p className="text-xs text-muted-foreground">{t("devices.hint")}</p>
      </div>

      {devices.list ? (
        <ul className="space-y-3">
          {devices.list.map((device) => {
            const Icon = isPhone(device) ? Smartphone : Monitor
            return (
              <li key={device.id} className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-tint text-primary" aria-hidden="true">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium wrap-anywhere">{nameOf(device)}</p>
                  {device.isCurrent ? (
                    <Badge variant="secondary">{t("devices.current")}</Badge>
                  ) : (
                    <p className="text-xs text-muted-foreground">{lastUsedOf(device)}</p>
                  )}
                </div>
                {!device.isCurrent && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={t("devices.removeNamed", { name: nameOf(device) })}
                    onClick={() => {
                      setSelected(device)
                      setConfirming(true)
                    }}
                  >
                    {t("devices.remove")}
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      ) : devices.failed ? (
        <LoadError message={t("devices.error.load")} onRetry={() => void devices.refetch()} />
      ) : (
        <Loading className="min-h-20 py-4" />
      )}

      <p className="text-xs text-muted-foreground">{t("devices.stolen")}</p>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={selected ? t("devices.confirmTitle", { name: nameOf(selected) }) : ""}
        description={selected ? t("devices.confirmDescription", { lastUsed: lastUsedOf(selected) }) : undefined}
        confirmLabel={t("devices.remove")}
        cancelLabel={t("devices.cancel")}
        variant="destructive"
        onConfirm={() => (selected ? devices.remove(selected.id) : false)}
      />
    </section>
  )
}
