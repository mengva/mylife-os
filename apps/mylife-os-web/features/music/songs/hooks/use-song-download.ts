"use client"

import { useState } from "react"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import { saveFromLink } from "@/lib/media/download-link"
import trpc from "@/lib/trpc/client"
import { LIBRARY_MAX_PAGE_SIZE } from "@workspace/shared/schema/music"
import { NS } from "../songs.constants"

/** Saves the audio of a song on the device: its main file, or else the newest one. */
export function useSongDownload() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const [isDownloading, setIsDownloading] = useState(false)

  const download = async (songId: string): Promise<void> => {
    setIsDownloading(true)
    try {
      // Asked again each time: the link lasts one to two hours.
      const { items } = await utils.app.music.library.list.fetch(
        { songId, sort: "newest", page: 1, limit: LIBRARY_MAX_PAGE_SIZE },
        { staleTime: 0 },
      )
      const audio = items.find(({ isPrimary }) => isPrimary) ?? items[0]
      if (audio) saveFromLink(audio.downloadUrl, audio.fileName)
      else toast.error(t("error.download"))
    } catch {
      toast.error(t("error.download"))
    } finally {
      setIsDownloading(false)
    }
  }

  return { download, isDownloading }
}
