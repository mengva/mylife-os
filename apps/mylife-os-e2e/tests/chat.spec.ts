import type { Page } from "@playwright/test"
import {
  attachDialog,
  attachedFiles,
  attachFromDevice,
  composer,
  expectPhoto,
  openChatBetween,
  openDeviceTab,
  recordVideo,
  sendButton,
} from "./helpers/chat"
import { fileRequests } from "./helpers/network"
import { TALL_RECEIPT as PHOTO, TALL_RECEIPT_WIDTH as PHOTO_WIDTH, WIDE_RECEIPT as PHOTO_2, WIDE_RECEIPT_WIDTH as PHOTO_2_WIDTH } from "./helpers/receipt-image"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

let friendPage: Page

test.beforeEach(async ({ page, newBrowser }) => {
  friendPage = await newBrowser()
  const friend = newUser("Anna")
  await register(page, newUser())
  await register(friendPage, friend)
  await openChatBetween(page, friendPage, friend)
})

test("photos and a text from the device reach the friend at once, and stay after a reload", async ({ page }) => {
  await attachFromDevice(page, [PHOTO, PHOTO_2])
  await expect(attachedFiles(page)).toHaveCount(2)
  await composer(page).fill("Look at these")
  await sendButton(page).click()

  await expect(attachedFiles(page)).toHaveCount(0)
  for (const viewer of [page, friendPage]) {
    await expect(viewer.getByRole("main").getByText("Look at these").last()).toBeVisible()
    await expectPhoto(viewer, PHOTO.name, PHOTO_WIDTH)
    await expectPhoto(viewer, PHOTO_2.name, PHOTO_2_WIDTH)
  }
  await friendPage.reload()
  await expectPhoto(friendPage, PHOTO.name, PHOTO_WIDTH)
})

test("a video without text can be played by the friend", async ({ page }) => {
  await attachFromDevice(page, [await recordVideo(page)])
  await sendButton(page).click()

  const video = friendPage.locator('video[aria-label="clip.webm"]')
  await expect(video).toHaveAttribute("preload", "metadata")
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.videoWidth)).toBe(160)
  await video.evaluate((element: HTMLVideoElement) => {
    element.muted = true
    return element.play()
  })
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0.3)
  await expect(friendPage.getByRole("main").getByText("🎥 Video").first()).toBeVisible()
})

test("a photo kept in the library is sent again without an upload", async ({ page }) => {
  await attachFromDevice(page, [PHOTO], { keep: true })
  await sendButton(page).click()
  await expectPhoto(friendPage, PHOTO.name, PHOTO_WIDTH)

  let uploads = 0
  page.on("request", (request) => {
    if (request.url().startsWith("https://api.cloudinary.com/")) uploads += 1
  })
  await page.getByRole("button", { name: "Add photos or videos" }).click()
  const dialog = attachDialog(page)
  await dialog.getByRole("button", { name: "Videos" }).click()
  await expect(dialog).toContainText("No photos or videos yet")
  await dialog.getByRole("button", { name: "Photos", exact: true }).click()
  await dialog.getByRole("button", { name: PHOTO.name }).click()
  await dialog.getByRole("button", { name: "Add 1 to the message" }).click()
  await expect(dialog).toBeHidden()
  await sendButton(page).click()

  await expect(friendPage.getByRole("main").getByRole("img", { name: PHOTO.name })).toHaveCount(2)
  expect(uploads).toBe(0)

  // The friend's own library stays empty.
  await friendPage.getByRole("button", { name: "Add photos or videos" }).click()
  await expect(attachDialog(friendPage)).toContainText("No photos or videos yet")
})

test("a file of another type or that is too large is refused before it is uploaded", async ({ page }) => {
  const dialog = await openDeviceTab(page)
  await dialog.locator('input[type="file"]').setInputFiles([
    { name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") },
    { name: "big.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(10 * 1024 * 1024 + 1) },
  ])
  await expect(dialog.getByRole("alert")).toContainText("notes.pdf: ")
  await expect(dialog.getByRole("alert")).toContainText("big.jpg: ")
  await page.keyboard.press("Escape")
  await expect(attachedFiles(page)).toHaveCount(0)
  await expect(sendButton(page)).toBeDisabled()
})

test("the file picker fits a phone, with its tabs above the files", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 })
  const dialog = await openDeviceTab(page)
  const [box, tabs, choose] = await Promise.all(
    [dialog, dialog.getByRole("tablist"), dialog.getByRole("button", { name: "Choose files" })].map((part) => part.boundingBox())
  )
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(360)
  expect(choose!.x + choose!.width).toBeLessThanOrEqual(box!.x + box!.width)
  expect(tabs!.y + tabs!.height).toBeLessThanOrEqual(choose!.y)
})

test("an upload that fails can be tried again", async ({ page }) => {
  let isOnline = false
  await page.route("https://api.cloudinary.com/**", (route) => (isOnline ? route.fallback() : route.abort()))
  await attachFromDevice(page, [PHOTO])
  await expect(attachedFiles(page).getByRole("alert")).toContainText("could not be uploaded")
  await expect(sendButton(page)).toBeDisabled()

  isOnline = true
  await attachedFiles(page).getByRole("button", { name: "Retry" }).click()
  await sendButton(page).click()
  await expectPhoto(friendPage, PHOTO.name, PHOTO_WIDTH)
})

test("only the people in the chat can open a photo, and nobody after it is deleted", async ({ page, newBrowser }) => {
  await attachFromDevice(page, [PHOTO])
  await sendButton(page).click()
  await expectPhoto(friendPage, PHOTO.name, PHOTO_WIDTH)

  const photo = friendPage.getByRole("main").getByRole("img", { name: PHOTO.name })
  const url = await photo.evaluate((image: HTMLImageElement) => image.src)
  const openIn = async (viewer: Page) => (await viewer.request.get(url)).status()
  expect(await openIn(friendPage)).toBe(200)
  const guest = await newBrowser()
  expect(await openIn(guest)).toBe(401)
  await register(guest, newUser("Stranger"))
  expect(await openIn(guest)).toBe(404)

  await page.getByRole("main").getByRole("img", { name: PHOTO.name }).hover()
  await page.getByRole("main").getByRole("button", { name: "Delete" }).last().click()
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click()
  await expect(photo).toHaveCount(0)
  expect(await openIn(friendPage)).toBe(404)
})

test("a photo far up in the chat is loaded when it is scrolled to", async ({ page }) => {
  await attachFromDevice(page, [PHOTO])
  await sendButton(page).click()
  await expectPhoto(friendPage, PHOTO.name, PHOTO_WIDTH)
  await composer(page).fill(Array.from({ length: 150 }, (_, line) => `Line ${line + 1}`).join("\n"))
  await sendButton(page).click()
  await expect(friendPage.getByRole("main").getByText("Line 150").last()).toBeVisible()

  const asked = fileRequests(friendPage)
  await friendPage.reload({ waitUntil: "networkidle" })
  const photo = friendPage.getByRole("main").getByRole("img", { name: PHOTO.name })
  await expect(photo).toBeAttached()
  // The chat opens at its end.
  await expect(photo).not.toBeInViewport()
  expect(asked).toEqual([])
  await photo.scrollIntoViewIfNeeded()
  await expectPhoto(friendPage, PHOTO.name, PHOTO_WIDTH)
})

/** Keeps the next answer with the list of chats until `release`, as on a slow connection. */
async function holdNextList(page: Page, release: Promise<unknown>): Promise<{ answered: Promise<void>; arrived: Promise<void> }> {
  const answered = Promise.withResolvers<void>()
  const arrived = Promise.withResolvers<void>()
  let isNext = true
  await page.route(/app\.chat\.conversations\.list(?!Messages)/, async (route) => {
    const isHeld = isNext
    isNext = false
    const response = await route.fetch()
    if (isHeld) {
      answered.resolve()
      await release
    }
    await route.fulfill({ response })
    if (isHeld) arrived.resolve()
  })
  return { answered: answered.promise, arrived: arrived.promise }
}

test("the first message of a chat stays seen when an older list arrives later", async ({ page }) => {
  // The new chat is not in the lists yet, so both load them again. Those answers are from before Anna read the message.
  const seen = Promise.withResolvers<void>()
  const lists = [await holdNextList(page, seen.promise), await holdNextList(friendPage, seen.promise)]
  await friendPage.route(/conversations\.markRead/, async (route) => {
    await Promise.all(lists.map((list) => list.answered))
    await route.continue()
  })

  await composer(page).fill("Hello Anna")
  await sendButton(page).click()
  await expect(page.getByText("Seen")).toBeVisible()
  seen.resolve()
  await Promise.all(lists.map((list) => list.arrived))

  await expect(page.getByRole("button", { name: /Anna Tester.*Hello Anna/ })).toBeVisible()
  await expect(page.getByText("Seen")).toBeVisible()
  await expect(friendPage.getByRole("button", { name: /Noy Tester.*Hello Anna/ })).toBeVisible()
  await expect(friendPage.getByLabel(/unread/)).toHaveCount(0)
})
