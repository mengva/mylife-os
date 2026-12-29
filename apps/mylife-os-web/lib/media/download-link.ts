/** Time left for the browser to ask for the file. */
const MARGIN_MS = 60_000

/** True when a private link (it says itself until when it works) can no longer be used. */
export function isLinkExpired(url: string, now: number = Date.now()): boolean {
  const expires = Number(new URLSearchParams(url.split("?")[1]).get("expires"))
  return expires - MARGIN_MS <= now
}

/** Lets the browser save the file; the page stays as it is. */
export function saveFromLink(url: string, fileName: string): void {
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
}
