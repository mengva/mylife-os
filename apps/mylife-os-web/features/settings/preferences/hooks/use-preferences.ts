"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/finance/finance-toast"
import type { ZodValidationUpdatePreferences } from "@/server/packages/schema/settings"
import { NS } from "../preferences.constants"

/** The user's saved preferences (schema defaults until the first save). */
export function usePreferences() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const query = trpc.app.settings.preferences.get.useQuery()
  const updateMutation = trpc.app.settings.preferences.update.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.app.settings.preferences.get.invalidate(),
        utils.app.settings.activityHistory.invalidate(),
      ])
    },
  })

  return {
    preferences: query.data,
    loading: query.isLoading,
    error: query.isError,
    saving: updateMutation.isPending,
    update: async (input: ZodValidationUpdatePreferences) => {
      const result = await runWithToast(updateMutation.mutateAsync(input), t("error.save"))
      return result.data
    },
  }
}
