import type { Locator, Page } from "@playwright/test"
import { expect, resetRateLimits } from "./test"
import type { User } from "./users"

/** Asks `friend` to be friends, who accepts; then both have their conversation open. */
export async function openChatBetween(page: Page, friendPage: Page, friend: User): Promise<void> {
  await page.goto("/chat/friends")
  await page.getByPlaceholder("Email or phone number").fill(friend.email)
  await page.getByRole("button", { name: "Search", exact: true }).click()
  await page.getByRole("button", { name: "Add friend" }).click()
  await expect(page.getByRole("button", { name: "Cancel request" }).first()).toBeVisible()

  await friendPage.goto("/chat/friends")
  await friendPage.getByRole("tab", { name: /^Requests/ }).click()
  await friendPage.getByRole("button", { name: "Accept" }).click()
  await friendPage.getByRole("tab", { name: /^Friends/ }).click()
  await friendPage.getByRole("main").getByRole("button", { name: "Message", exact: true }).click()
  await expect(composer(friendPage)).toBeVisible()

  await page.reload()
  await page.getByRole("main").getByRole("button", { name: "Message", exact: true }).click()
  await expect(composer(page)).toBeVisible()
  // Two people have made many requests from one address by now.
  await resetRateLimits()
}

export const composer = (page: Page): Locator => page.getByRole("textbox", { name: "Write a message…" })
export const sendButton = (page: Page): Locator => page.getByRole("button", { name: "Send", exact: true })
export const attachDialog = (page: Page): Locator => page.getByRole("dialog", { name: "Add photos or videos" })
export const attachedFiles = (page: Page): Locator => page.getByRole("list", { name: "Files of this message" }).getByRole("listitem")

export async function openDeviceTab(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: "Add photos or videos" }).click()
  const dialog = attachDialog(page)
  await dialog.getByRole("tab", { name: "This device" }).click()
  return dialog
}

interface LocalFile {
  name: string
  mimeType: string
  buffer: Buffer
}

export async function attachFromDevice(page: Page, files: LocalFile[], options: { keep?: boolean } = {}): Promise<void> {
  const dialog = await openDeviceTab(page)
  if (options.keep) await dialog.getByRole("checkbox", { name: "Keep in my library" }).click()
  await dialog.locator('input[type="file"]').setInputFiles(files)
  await expect(dialog).toBeHidden()
}

/** A real WebM video of about a second, 160 x 120, recorded by the browser itself. */
export async function recordVideo(page: Page, name = "clip.webm"): Promise<LocalFile> {
  // Now and then Chrome records nothing: a file of 110 bytes, without a picture. Then once more.
  for (let attempt = 0; attempt < 5; attempt++) {
    const bytes = await recordCanvas(page)
    if (bytes.length > EMPTY_VIDEO_BYTES) return { name, mimeType: "video/webm", buffer: Buffer.from(bytes) }
  }
  throw new Error("Chrome recorded only empty videos")
}

/** More than a WebM file without a picture has, and less than any with one. */
const EMPTY_VIDEO_BYTES = 500

const recordCanvas = (page: Page): Promise<number[]> =>
  page.evaluate(async () => {
    const canvas = document.createElement("canvas")
    canvas.width = 160
    canvas.height = 120
    const context = canvas.getContext("2d")!
    const recorder = new MediaRecorder(canvas.captureStream(20), { mimeType: "video/webm" })
    const parts: Blob[] = []
    recorder.ondataavailable = (event) => parts.push(event.data)
    const stopped = new Promise((resolve) => (recorder.onstop = resolve))
    recorder.start()
    for (let frame = 0; frame < 20; frame++) {
      context.fillStyle = `hsl(${frame * 18} 80% 50%)`
      context.fillRect(0, 0, 160, 120)
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    recorder.stop()
    await stopped
    return [...new Uint8Array(await new Blob(parts).arrayBuffer())]
  })

/** The picture really arrived and was drawn: a broken one has width 0. */
export const expectPhoto = (page: Page, name: string, width: number) =>
  expect
    .poll(() => page.getByRole("main").getByRole("img", { name }).last().evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBe(width)
