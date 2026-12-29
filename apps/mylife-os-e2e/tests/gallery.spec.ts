import type { Page } from "@playwright/test"
import { attachDialog, attachFromDevice, expectPhoto, openChatBetween, recordVideo, sendButton } from "./helpers/chat"
import { expectDownload, storedFiles, watchUploads } from "./helpers/download"
import { breakRequests } from "./helpers/network"
import { TALL_RECEIPT as PHOTO, TALL_RECEIPT_WIDTH as PHOTO_WIDTH, WIDE_RECEIPT as PHOTO_2, WIDE_RECEIPT_WIDTH as PHOTO_2_WIDTH } from "./helpers/receipt-image"
import { expect, resetRateLimits, test } from "./helpers/test"
import { restoreFromTrash } from "./helpers/trash"
import { newUser, register } from "./helpers/users"

type LocalFile = typeof PHOTO

const chooseFiles = (page: Page, files: LocalFile[]) => page.getByRole("main").locator('input[type="file"]').setInputFiles(files)
const tile = (page: Page, name: string) => page.getByRole("main").getByRole("button", { name, exact: true })
const filter = (page: Page, name: string) => page.getByRole("group", { name: "Show" }).getByRole("button", { name })
const viewer = (page: Page) => page.getByRole("dialog")

/** Opens the gallery and adds the files to it. */
async function addToGallery(page: Page, files: LocalFile[]): Promise<void> {
  // All tests share one address: together they are more requests a minute than a person makes.
  await resetRateLimits()
  await page.goto("/gallery")
  await chooseFiles(page, files)
  for (const { name } of files) await expect(tile(page, name)).toBeVisible()
  await expect(page.getByRole("list", { name: "Files being added" })).toHaveCount(0)
}

/** Deletes the open item, and waits until the server has done it and the page can be used again. */
async function deleteOpenItem(page: Page): Promise<void> {
  await viewer(page).getByRole("button", { name: "Delete" }).click()
  const answer = page.waitForResponse((response) => response.url().includes("gallery.remove"))
  await page.getByRole("dialog", { name: /^Delete / }).getByRole("button", { name: "Delete" }).click()
  expect((await answer).status()).toBe(200)
  await expect(page.locator('[role="dialog"]')).toHaveCount(0)
}

test("photos and a video are added, filtered, and looked through one by one", async ({ page }) => {
  await register(page, newUser())
  await addToGallery(page, [PHOTO, PHOTO_2, await recordVideo(page)])
  await expect(page.getByText("3 files added to the gallery.")).toBeVisible()

  await filter(page, "Videos").click()
  await expect(tile(page, PHOTO.name)).toHaveCount(0)
  await tile(page, "clip.webm").click()
  const video = viewer(page).locator("video")
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.videoWidth)).toBe(160)
  await video.evaluate((element: HTMLVideoElement) => {
    element.muted = true
    return element.play()
  })
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0.3)
  await page.keyboard.press("Escape")
  await expect(viewer(page)).toHaveCount(0)

  await filter(page, "Photos").click()
  await expect(tile(page, "clip.webm")).toHaveCount(0)
  const tiles = page.getByRole("main").getByRole("listitem").getByRole("button")
  await expect(tiles).toHaveCount(2)
  await tiles.first().click()
  const widthShown = () => viewer(page).getByRole("img").evaluate((image: HTMLImageElement) => image.naturalWidth)
  await expect(viewer(page).getByRole("button", { name: "Previous" })).toBeDisabled()
  await expect.poll(widthShown).toBeGreaterThan(0)
  const first = await widthShown()
  const second = first === PHOTO_WIDTH ? PHOTO_2_WIDTH : PHOTO_WIDTH
  await viewer(page).getByRole("button", { name: "Next" }).click()
  await expect.poll(widthShown).toBe(second)
  await expect(viewer(page).getByRole("button", { name: "Next" })).toBeDisabled()
  await page.keyboard.press("ArrowLeft")
  await expect.poll(widthShown).toBe(first)
})

test("a photo and a video are downloaded as they were uploaded, also when the page was open for hours", async ({ page }) => {
  await register(page, newUser())
  const photo = { ...PHOTO, name: "ວັງວຽງ 1.webp" }
  const video = await recordVideo(page)
  await addToGallery(page, [photo, video])

  const button = viewer(page).getByRole("button", { name: "Download" })
  for (const file of [photo, video]) {
    await tile(page, file.name).click()
    await expectDownload(page, button, file)
    await expect(viewer(page)).toBeVisible() // the page stays as it is
    await page.keyboard.press("Escape")
    await expect(viewer(page)).toHaveCount(0)
  }

  // The first answer has links that no longer work: a click brings new ones.
  let isFirst = true
  await page.route(/gallery\.list/, async (route) => {
    if (!isFirst) return route.fallback()
    isFirst = false
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()).replace(/expires=\d+/g, "expires=1000") })
  })
  await page.reload()
  await tile(page, photo.name).click()
  await expectDownload(page, button, photo)
})

test("caption, date and heart are saved, and come back from the trash", async ({ page }) => {
  await register(page, newUser())
  await addToGallery(page, [PHOTO, PHOTO_2])
  await tile(page, PHOTO.name).click()

  const dialog = viewer(page)
  await dialog.getByRole("button", { name: "Edit" }).click()
  await dialog.getByLabel("Caption").fill("x".repeat(501))
  await dialog.getByRole("button", { name: "Save" }).click()
  await expect(dialog.getByRole("alert")).toContainText("500")
  await dialog.getByLabel("Caption").fill("Vang Vieng")
  await dialog.getByLabel("Date taken").fill("2025-03-09")
  await dialog.getByRole("button", { name: "Save" }).click()
  await expect(dialog.getByRole("heading", { name: "Vang Vieng" })).toBeVisible()
  await dialog.getByRole("button", { name: "Favorite" }).click()
  await expect(dialog.getByRole("button", { name: "Favorite" })).toHaveAttribute("aria-pressed", "true")
  await page.keyboard.press("Escape")

  const march = page.getByRole("region", { name: "March 2025" })
  await expect(march.getByRole("button")).toHaveCount(1)
  await filter(page, "Favorites").click()
  await expect(tile(page, PHOTO_2.name)).toHaveCount(0)

  // Saying no comes back to the photo.
  await tile(page, "Vang Vieng").click()
  await viewer(page).getByRole("button", { name: "Delete" }).click()
  const question = page.getByRole("dialog", { name: /^Delete / })
  await question.getByRole("button", { name: "Cancel" }).click()
  await expect(page.locator('[role="dialog"][data-state]')).toHaveCount(0) // also when it is still fading out
  await expect(viewer(page).getByRole("img", { name: "Vang Vieng" })).toBeVisible()
  await deleteOpenItem(page)
  await expect(page.getByText("No favorites yet", { exact: false })).toBeVisible()

  await restoreFromTrash(page, "Vang Vieng")
  await page.goto("/gallery")
  await filter(page, "Favorites").click()
  await march.getByRole("button", { name: "Vang Vieng" }).click()
  await expect.poll(() => viewer(page).getByRole("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(PHOTO_WIDTH)
})

test("a photo deleted from the gallery stays in the chats that show it", async ({ page, newBrowser }) => {
  const friendPage = await newBrowser()
  const friend = newUser("Kham")
  await register(page, newUser())
  await register(friendPage, friend)
  await openChatBetween(page, friendPage, friend)

  // One sent from the device and kept, and one added in the gallery and sent from there.
  await attachFromDevice(page, [PHOTO], { keep: true })
  await sendButton(page).click()
  await expectPhoto(friendPage, PHOTO.name, PHOTO_WIDTH)
  const chatUrl = page.url()
  await addToGallery(page, [PHOTO_2])
  await expect(tile(page, PHOTO.name)).toBeVisible()
  await page.goto(chatUrl)
  await page.getByRole("button", { name: "Add photos or videos" }).click()
  await attachDialog(page).getByRole("button", { name: PHOTO_2.name }).click()
  await attachDialog(page).getByRole("button", { name: "Add 1 to the message" }).click()
  await sendButton(page).click()
  await expectPhoto(friendPage, PHOTO_2.name, PHOTO_2_WIDTH)

  await page.goto("/gallery")
  for (const { name } of [PHOTO, PHOTO_2]) {
    await tile(page, name).click()
    await deleteOpenItem(page)
    await expect(tile(page, name)).toHaveCount(0)
  }
  await page.reload()
  await expect(page.getByText("No photos or videos yet", { exact: false })).toBeVisible()

  for (const reader of [page, friendPage]) {
    await reader.goto(chatUrl)
    await expectPhoto(reader, PHOTO.name, PHOTO_WIDTH)
    await expectPhoto(reader, PHOTO_2.name, PHOTO_2_WIDTH)
  }
  // Undo of the last one works too.
  await restoreFromTrash(page, PHOTO_2.name)
  await page.goto("/gallery")
  await expect(tile(page, PHOTO_2.name)).toBeVisible()
  // The friend's own gallery never had them.
  await friendPage.goto("/gallery")
  await expect(friendPage.getByText("No photos or videos yet", { exact: false })).toBeVisible()
})

test("a photo is in the cloud until it is deleted forever, except while a chat shows it", async ({ page, newBrowser }) => {
  const friendPage = await newBrowser()
  const friend = newUser("Kham")
  await register(page, newUser())
  await register(friendPage, friend)
  await openChatBetween(page, friendPage, friend)
  const chatUrl = page.url()
  const uploads = watchUploads(page)
  await attachFromDevice(page, [PHOTO], { keep: true })
  await sendButton(page).click()
  await expectPhoto(friendPage, PHOTO.name, PHOTO_WIDTH)
  const video = await recordVideo(page)
  await addToGallery(page, [PHOTO_2])
  await addToGallery(page, [video])
  expect(uploads).toHaveLength(3)

  for (const { name } of [PHOTO, PHOTO_2, video]) {
    await tile(page, name).click()
    await deleteOpenItem(page)
  }
  expect(await storedFiles(uploads)).toEqual([200, 200, 200])

  // One by its own button, the others by emptying the trash.
  await page.goto("/settings/trash")
  const rows = page.getByRole("main").getByRole("listitem")
  await rows.filter({ hasText: PHOTO_2.name }).getByRole("button", { name: "Delete forever" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Delete forever" }).click()
  await expect(rows).toHaveCount(2)
  await expect.poll(() => storedFiles(uploads)).toEqual([200, 404, 200])

  await page.getByRole("button", { name: "Empty trash" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Empty trash" }).click()
  await expect(rows).toHaveCount(0)
  await expect.poll(() => storedFiles(uploads)).toEqual([200, 404, 404])
  await friendPage.goto(chatUrl)
  await expectPhoto(friendPage, PHOTO.name, PHOTO_WIDTH)
})

test("a wrong file is refused with a reason, and a failed one can be tried again", async ({ page }) => {
  await register(page, newUser())
  await page.goto("/gallery")
  const repair = await breakRequests(page, "gallery.createUpload")
  await chooseFiles(page, [
    { name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") },
    { name: "huge.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(10 * 1024 * 1024 + 1) },
    PHOTO,
  ])
  const refused = page.getByRole("main").getByRole("alert").first()
  await expect(refused).toContainText("notes.pdf: Only JPG, PNG, WebP images")
  await expect(refused).toContainText("huge.jpg:")

  const uploads = page.getByRole("list", { name: "Files being added" }).getByRole("listitem")
  await expect(uploads).toHaveCount(1)
  repair()
  await uploads.getByRole("button", { name: `Try ${PHOTO.name} again` }).click()
  await expect(tile(page, PHOTO.name)).toBeVisible()
  await expect(uploads).toHaveCount(0)
})

test("the gallery and its window fit a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await register(page, newUser())
  await addToGallery(page, [PHOTO, PHOTO_2])
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(await overflow()).toBeLessThanOrEqual(0)
  await tile(page, PHOTO.name).click()
  for (const name of ["Previous", "Next", "Favorite", "Download", "Edit", "Delete"]) {
    await expect(viewer(page).getByRole("button", { name, exact: true })).toBeInViewport({ ratio: 0.99 })
  }
  await viewer(page).getByRole("button", { name: "Edit" }).click()
  await expect(viewer(page).getByRole("button", { name: "Save" })).toBeInViewport({ ratio: 0.99 })
  expect(await overflow()).toBeLessThanOrEqual(0)
})
