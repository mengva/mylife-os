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

/** The photos and other private files the page asks for, from now on. */
export function fileRequests(page: Page): string[] {
  const asked: string[] = []
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/media/")) asked.push(request.url())
  })
  return asked
}

/** Gives the next answer links to files that no longer work, as when the page was open for hours. */
export async function expireLinksOnce(page: Page, procedure: string): Promise<void> {
  let isNext = true
  await page.route((url) => calls(url, procedure), async (route) => {
    if (!isNext) return route.fallback()
    isNext = false
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()).replace(/expires=\d+/g, "expires=1000") })
  })
}

/** Puts `count` changed copies of the first row before the rows of a list: a long page without the work of filling it. */
export async function lengthenList(page: Page, procedure: string, count: number, change: Record<string, unknown>): Promise<void> {
  await page.route((url) => calls(url, procedure), async (route) => {
    const response = await route.fetch()
    const answers = (await response.json()) as { result: { data: { json: { items: Record<string, unknown>[] } } } }[]
    const asked = new URL(route.request().url()).pathname.replace(TRPC_PREFIX, "").split(",")
    const list = answers[asked.indexOf(procedure)]!.result.data.json
    const copies = Array.from({ length: count }, (_, index) => ({ ...list.items[0], id: `copy-${index}`, ...change }))
    list.items = [...copies, ...list.items]
    await route.fulfill({ response, json: answers })
  })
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

/** Answers with something that is no list, so that whatever shows it breaks. */
export async function breakAnswer(page: Page, procedure: string): Promise<void> {
  await page.route((url) => calls(url, procedure), async (route) => {
    const response = await route.fetch()
    const answers = (await response.json()) as { result: { data: unknown } }[]
    const asked = new URL(route.request().url()).pathname.replace(TRPC_PREFIX, "").split(",")
    answers[asked.indexOf(procedure)]!.result.data = { json: {} }
    await route.fulfill({ response, json: answers })
  })
}
