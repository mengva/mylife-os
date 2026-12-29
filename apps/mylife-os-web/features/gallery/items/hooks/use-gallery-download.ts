"use client"

import { useT } from "next-i18next/client"
import { useDownload } from "@/lib/media/use-download"
import { NS } from "../items.constants"
import type { GalleryItem } from "../items.types"
import { downloadUrlOf } from "../items.utils"

/** Saves the original of a photo or video on the device. `reload` brings the items with new links. */
export function useGalleryDownload(reload: () => Promise<GalleryItem[]>) {
  const { t } = useT(NS)
  const download = useDownload(t("downloadError"))

  return (item: GalleryItem): Promise<void> =>
    download({
      fileName: item.fileName,
      url: downloadUrlOf(item.url),
      reload: async () => {
        const fresh = (await reload()).find(({ id }) => id === item.id)
        return fresh && downloadUrlOf(fresh.url)
      },
    })
}
