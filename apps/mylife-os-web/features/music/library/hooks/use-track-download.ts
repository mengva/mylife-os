"use client"

import { useT } from "next-i18next/client"
import { useDownload } from "@/lib/media/use-download"
import { NS } from "../library.constants"
import type { LibraryTrack } from "../library.types"

/** Saves an audio file on the device, as it was uploaded. `reload` brings the tracks with new links. */
export function useTrackDownload(reload: () => Promise<LibraryTrack[]>) {
  const { t } = useT(NS)
  const download = useDownload(t("tracks.downloadError"))

  return (track: LibraryTrack): Promise<void> =>
    download({
      fileName: track.fileName,
      url: track.downloadUrl,
      reload: async () => (await reload()).find(({ id }) => id === track.id)?.downloadUrl,
    })
}
