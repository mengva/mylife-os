"use client"

import { useState } from "react"
import { TRPCClientError } from "@trpc/client"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { useImageUpload } from "@/lib/media/use-image-upload"
import { NS } from "../profile.constants"

/**
 * Change or remove the profile photo. Saved at once (not with the profile form): upload the
 * image, then link it (the API checks the stored file). Errors are shown as toasts.
 */
export function useProfileAvatar() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const upload = useImageUpload()
  const [busy, setBusy] = useState(false)
  const setAvatar = trpc.app.settings.profile.setAvatar.useMutation({
    onSuccess: async () => {
      // Chat shows the photo too.
      await Promise.all([
        utils.app.settings.profile.get.invalidate(),
        utils.app.settings.activityHistory.invalidate(),
        utils.app.chat.invalidate(),
      ])
    },
  })

  const run = async (task: () => Promise<void>): Promise<boolean> => {
    setBusy(true)
    try {
      await task()
      return true
    } catch {
      return false // the toast is already shown
    } finally {
      setBusy(false)
    }
  }

  return {
    busy,
    /** Uploads and sets the photo; true when it was saved. */
    change: (file: File) =>
      run(async () => {
        let assetId: string
        try {
          assetId = await upload("PROFILE_AVATAR", file)
        } catch (error) {
          // API refusals (e.g. too many uploads) come localized; a storage or network failure gets ours.
          toast.error(error instanceof TRPCClientError && error.message ? error.message : t("avatar.uploadError"))
          throw error
        }
        await runWithToast(setAvatar.mutateAsync({ assetId }), t("avatar.saveError"))
      }),
    /** Removes the photo; true when it was removed. */
    remove: () =>
      run(async () => {
        await runWithToast(setAvatar.mutateAsync({ assetId: null }), t("avatar.saveError"))
      }),
  }
}
