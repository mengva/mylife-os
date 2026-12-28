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
