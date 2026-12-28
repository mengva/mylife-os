import type { Page } from "@playwright/test"
import { TRPC_PREFIX } from "../../src/settings"

const calls = (url: URL, procedure: string) => url.pathname.startsWith(TRPC_PREFIX) && url.pathname.includes(procedure)

/** Drops every request that asks for this, as without a connection. The answer lets them through again. */
export async function breakRequests(page: Page, procedure: string): Promise<() => void> {
  let broken = true
  await page.route((url) => broken && calls(url, procedure), (route) => route.abort())
  return () => {
    broken = false
  }
}

/** Answers a list with nothing in it; what is asked for in the same request is left as it is. */
export async function emptyList(page: Page, procedure: string): Promise<void> {
  await page.route((url) => calls(url, procedure), async (route) => {
    const response = await route.fetch()
    const answers = (await response.json()) as { result: { data: unknown } }[]
    const asked = new URL(route.request().url()).pathname.replace(TRPC_PREFIX, "").split(",")
    answers[asked.indexOf(procedure)]!.result.data = { json: [] }
    await route.fulfill({ response, json: answers })
  })
}
