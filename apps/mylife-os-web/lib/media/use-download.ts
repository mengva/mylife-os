"use client"

import toast from "react-hot-toast"
import { isLinkExpired, saveFromLink } from "./download-link"

interface DownloadFile {
  fileName: string
  /** The link the page has; left out when it has none yet. */
  url?: string
  /** Asks the API for a new link: a page that was open for hours has old ones. */
  reload: () => Promise<string | undefined>
}

/** Saves a private file on the device, or shows `errorText` when there is no link that works. */
export function useDownload(errorText: string) {
  return async ({ fileName, url, reload }: DownloadFile): Promise<void> => {
    const link = url && !isLinkExpired(url) ? url : await reload().catch(() => undefined)
    if (!link || isLinkExpired(link)) {
      toast.error(errorText)
      return
    }
    saveFromLink(link, fileName)
  }
}
