"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import type { ZodValidationUpdateProfile } from "@workspace/shared/schema/settings"
import { NS } from "../profile.constants"

/** The signed-in user's profile and sign-in overview. */
export function useProfile() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const query = trpc.app.settings.profile.get.useQuery()
  const updateMutation = trpc.app.settings.profile.update.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.app.settings.profile.get.invalidate(),
        utils.app.settings.activityHistory.invalidate(),
      ])
    },
  })

  return {
    overview: query.data,
    loading: query.isLoading,
    error: query.isError,
    refetch: query.refetch,
    saving: updateMutation.isPending,
    update: async (input: ZodValidationUpdateProfile) => {
      const result = await runWithToast(updateMutation.mutateAsync(input), t("error.save"))
      return result.data
    },
  }
}
