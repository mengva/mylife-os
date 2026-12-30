import { test as base, expect, type BrowserContext, type Page } from "@playwright/test"
import { API_URL, FAKES_URL, WEB_URL } from "../../src/settings"

const OWN_ORIGINS = [WEB_URL, API_URL]
const STORAGE_UPLOAD = "https://api.cloudinary.com/**"
/** Where the browser plays audio from: .../video/upload/v1/<public id>. */
const STORAGE_AUDIO = /^https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/(?:v\d+\/)?([^?]+)/

/** Forgets how many requests were made: without this, the limits meant for one visitor would add up. */
export const resetRateLimits = () => fetch(`${FAKES_URL}/reset-rate-limits`)

/** Keeps a browser on this computer: uploads go to the test storage, anything else outside is refused. */
async function stayLocal(context: BrowserContext): Promise<void> {
  await context.route(
    (url) => url.protocol.startsWith("http") && !OWN_ORIGINS.includes(url.origin),
    (route) => route.abort()
  )
  await context.route(STORAGE_UPLOAD, async (route) => {
    const request = route.request()
    const stored = await fetch(`${FAKES_URL}/upload`, {
      method: "POST",
      headers: { "Content-Type": (await request.headerValue("content-type")) ?? "" },
      body: new Uint8Array(request.postDataBuffer() ?? []),
    })
    await route.fulfill({
      status: stored.status,
      headers: { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" },
      body: await stored.text(),
    })
  })
  await context.route(STORAGE_AUDIO, async (route) => {
    const publicId = decodeURIComponent(STORAGE_AUDIO.exec(route.request().url())![1]!)
    const stored = await fetch(`${FAKES_URL}/images/${encodeURIComponent(publicId)}`)
    await route.fulfill({
      status: stored.status,
      headers: { "Content-Type": stored.headers.get("content-type") ?? "" },
      body: Buffer.from(await stored.arrayBuffer()),
    })
  })
}

/**
 * The greeting and the mood question lie over the buttons of a page until they are closed, so they
 * are closed as soon as they appear. Not with the mouse: an open menu or dialog can lie over them.
 * The next one can appear at once, so the button need not disappear. A greeting also closes by itself,
 * and then there is nothing left to click.
 */
const closeGreetings = (page: Page): Promise<void> => {
  const closeButton = page.getByRole("status").getByRole("button", { name: "Close greeting" })
  return page.addLocatorHandler(closeButton, () => closeButton.dispatchEvent("click", undefined, { timeout: 1_000 }).catch(() => undefined), { noWaitAfter: true })
}

interface Fixtures {
  prepared: void
  /** Closes greetings and the mood question; off in the tests of these. */
  withoutGreetings: boolean
  /** Opens another browser: its own cookies and its own device. */
  newBrowser: () => Promise<Page>
}

export const test = base.extend<Fixtures>({
  withoutGreetings: [true, { option: true }],
  prepared: [
    async ({ context, page, withoutGreetings }, use) => {
      await resetRateLimits()
      await stayLocal(context)
      if (withoutGreetings) await closeGreetings(page)
      await use()
    },
    { auto: true },
  ],
  newBrowser: async ({ browser }, use) => {
    const opened: BrowserContext[] = []
    await use(async () => {
      // Another person has another address in real life. Here all share one, and its limit.
      await resetRateLimits()
      const context = await browser.newContext()
      opened.push(context)
      await stayLocal(context)
      const page = await context.newPage()
      await closeGreetings(page)
      return page
    })
    await Promise.all(opened.map((context) => context.close()))
  },
})

export { expect }
