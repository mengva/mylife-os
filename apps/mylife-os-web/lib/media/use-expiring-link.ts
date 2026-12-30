"use client"

import { useState } from "react"

/**
 * A private link lasts one to two hours, and every load of the data brings a new one. The link in use is
 * kept until it fails, so a video does not start again; then `onExpired` loads the data and the new link
 * takes its place.
 */
export function useExpiringLink(latest: string | null, onExpired: () => void) {
  const [url, setUrl] = useState(latest)
  const [failed, setFailed] = useState(false)
  if (failed && latest !== url) {
    setUrl(latest)
    setFailed(false)
  }

  const onError = () => {
    setFailed(true)
    if (latest === url) onExpired()
  }
  return { url, failed, onError }
}

/**
 * For a photo that can be replaced by another one: always the newest link. A link that fails is null, and
 * `onExpired` loads the data for a new one. When the same link comes back, the file is gone, and it stays null.
 */
export function useNewestLink(latest: string | null, onExpired?: () => void) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const onError = () => {
    setFailedUrl(latest)
    onExpired?.()
  }
  return { url: latest === failedUrl ? null : latest, onError }
}
