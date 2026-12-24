"use client"

import { TRPCClientError } from "@trpc/client"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { useImageUpload } from "@/lib/media/use-image-upload"
import { NS } from "../contacts.constants"
import type { PhotoChange } from "../contacts.types"

export const KEEP_PHOTO: PhotoChange = { kind: "keep" }

/**
 * Applies a photo change to a saved contact: uploads the image, then sets it as the photo
 * (the API checks the stored file). Errors are shown as toasts and re-thrown.
 */
export function useContactPhoto() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const upload = useImageUpload()
  const setAvatar = trpc.app.finance.contacts.setAvatar.useMutation({
    onSuccess: () => utils.app.finance.contacts.invalidate(),
  })

  return async (contactId: string, change: PhotoChange): Promise<void> => {
    if (change.kind === "keep") return
    if (change.kind === "remove") {
      await runWithToast(setAvatar.mutateAsync({ contactId, assetId: null }), t("error.photo"))
      return
    }
    let assetId: string
    try {
      assetId = await upload("CONTACT_AVATAR", change.file)
    } catch (error) {
      // API refusals (e.g. too many uploads) come localized; a storage or network failure gets ours.
      toast.error(error instanceof TRPCClientError && error.message ? error.message : t("error.photoUpload"))
      throw error
    }
    await runWithToast(setAvatar.mutateAsync({ contactId, assetId }), t("error.photo"))
  }
}
