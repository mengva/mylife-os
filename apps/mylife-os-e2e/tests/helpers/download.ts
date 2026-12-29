import { readFile } from "node:fs/promises"
import type { Locator, Page } from "@playwright/test"
import { FAKES_URL } from "../../src/settings"
import { expect } from "./test"

/** Presses the button; the browser then saves exactly this file, under its own name. */
export async function expectDownload(page: Page, button: Locator, file: { name: string; buffer: Buffer }): Promise<void> {
  const started = page.waitForEvent("download")
  await button.click()
  const download = await started
  expect(download.suggestedFilename()).toBe(file.name)
  expect((await readFile(await download.path())).equals(file.buffer)).toBe(true)
}

/** The storage ids of the files this page uploads from now on. */
export function watchUploads(page: Page): string[] {
  const ids: string[] = []
  page.on("request", (request) => {
    if (!request.url().startsWith("https://api.cloudinary.com/")) return
    const id = /name="public_id"\r\n\r\n([^\r]+)/.exec(request.postDataBuffer()?.toString("latin1") ?? "")?.[1]
    if (id) ids.push(id)
  })
  return ids
}

/** What storage says about each file: 200 while it is there, 404 when it is gone. */
export const storedFiles = (ids: string[]): Promise<number[]> =>
  Promise.all(ids.map(async (id) => (await fetch(`${FAKES_URL}/images/${encodeURIComponent(id)}`)).status))
