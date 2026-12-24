"use client"

import { TRPCClientError } from "@trpc/client"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { useImageUpload } from "@/lib/media/use-image-upload"
import { NS } from "../songs.constants"

/** What the form will do with the cover when the song is saved. */
export type CoverChange =
  | { kind: "keep" }
  /** `previewUrl` is a local object URL; SongCoverField releases it when the change is replaced. */
  | { kind: "file"; file: File; previewUrl: string }
  | { kind: "remove" }

export const KEEP_COVER: CoverChange = { kind: "keep" }

/**
 * Applies a cover change to a saved song: uploads the image, then sets it as the cover
 * (the API checks the stored file). Errors are shown as toasts and re-thrown.
 */
export function useSongCover() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const upload = useImageUpload()
  const setCover = trpc.app.music.songs.setCover.useMutation({ onSuccess: () => utils.app.music.songs.invalidate() })

  return async (songId: string, change: CoverChange): Promise<void> => {
    if (change.kind === "keep") return
    if (change.kind === "remove") {
      await runWithToast(setCover.mutateAsync({ id: songId, assetId: null }), t("error.cover"))
      return
    }
    let assetId: string
    try {
      assetId = await upload("SONG_COVER", change.file)
    } catch (error) {
      // API refusals (e.g. too many uploads) come localized; a storage or network failure gets ours.
      toast.error(error instanceof TRPCClientError && error.message ? error.message : t("error.coverUpload"))
      throw error
    }
    await runWithToast(setCover.mutateAsync({ id: songId, assetId }), t("error.cover"))
  }
}
