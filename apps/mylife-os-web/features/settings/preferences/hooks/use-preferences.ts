"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import type { ZodValidationUpdatePreferences } from "@workspace/shared/schema/settings"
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
        // These pages start with the default currency.
        utils.app.dashboard.invalidate(),
        utils.app.reports.invalidate(),
        utils.app.finance.overview.invalidate(),
        // Weekly habits start on the chosen day.
        utils.app.personalGrowth.habits.invalidate(),
      ])
    },
  })

  return {
    preferences: query.data,
    loading: query.isLoading,
    error: query.isError,
    refetch: query.refetch,
    saving: updateMutation.isPending,
    update: async (input: ZodValidationUpdatePreferences) => {
      const result = await runWithToast(updateMutation.mutateAsync(input), t("error.save"))
      return result.data
    },
  }
}
