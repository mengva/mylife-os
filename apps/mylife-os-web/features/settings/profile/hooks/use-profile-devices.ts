"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { NS } from "../profile.constants"

/** The devices that can sign in without a code, and removing one of them. */
export function useProfileDevices() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const query = trpc.app.settings.profile.devices.useQuery()
  const revoke = trpc.app.auth.revokeDevice.useMutation({
    // The overview counts sessions and devices.
    onSuccess: () => utils.app.settings.profile.invalidate(),
  })

  return {
    list: query.data,
    refetch: query.refetch,
    failed: query.isError,
    /** Ends the sessions of the device at once; true when it was removed. */
    remove: async (deviceId: string): Promise<boolean> => {
      try {
        await runWithToast(revoke.mutateAsync({ deviceId }), t("devices.error.remove"))
        return true
      } catch {
        return false // the toast is already shown
      }
    },
  }
}
