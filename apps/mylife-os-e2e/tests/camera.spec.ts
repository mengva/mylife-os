import type { Page } from "@playwright/test"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

// Chrome's own test camera: a moving picture, and two cameras to choose from.
test.use({ launchOptions: { args: ["--use-fake-device-for-media-stream=device-count=2"] } })

const camera = (page: Page) => page.getByRole("dialog", { name: "Take a photo" })
const shutter = (page: Page) => camera(page).getByRole("button", { name: "Take the photo now" })
const taken = (page: Page) => camera(page).getByRole("img", { name: "The photo you took" })
const tiles = (page: Page) => page.getByRole("main").getByRole("button", { name: /^photo-.*\.jpg$/ })

/** Remembers every camera that is opened, to see later whether it is still on. */
const watchCameras = (page: Page) =>
  page.addInitScript(() => {
    const devices = navigator.mediaDevices
    const open = devices.getUserMedia.bind(devices)
    const opened: MediaStreamTrack[] = []
    Object.assign(window, { opened })
    devices.getUserMedia = async (options) => {
      const stream = await open(options)
      opened.push(...stream.getTracks())
      return stream
    }
  })
const camerasOn = (page: Page) =>
  page.evaluate(() => (window as unknown as { opened: MediaStreamTrack[] }).opened.map(({ kind, readyState }) => `${kind} ${readyState}`))

async function openCamera(page: Page): Promise<void> {
  await page.goto("/gallery")
  await page.getByRole("main").getByRole("button", { name: "Take a photo" }).click()
  await expect(shutter(page)).toBeEnabled()
}

const countUploads = (page: Page) => {
  const uploads: string[] = []
  page.on("request", (request) => {
    if (request.url().startsWith("https://api.cloudinary.com/")) uploads.push(request.url())
  })
  return uploads
}

test("a photo goes to the cloud only when it is saved, and the camera goes off with the window", async ({ page, context }) => {
  await context.grantPermissions(["camera"])
  await watchCameras(page)
  await register(page, newUser())
  const uploads = countUploads(page)
  await openCamera(page)
  expect(await camerasOn(page)).toEqual(["video live"])

  await shutter(page).click()
  await expect(taken(page)).toBeVisible()
  await camera(page).getByRole("button", { name: "Take again" }).click()
  await expect(taken(page)).toHaveCount(0)
  expect(uploads).toHaveLength(0)

  // Two in a row, as large as the camera gives them.
  const width = await camera(page).locator("video").evaluate((video: HTMLVideoElement) => video.videoWidth)
  expect(width).toBeGreaterThanOrEqual(1280)
  for (let photo = 0; photo < 2; photo++) {
    await shutter(page).click()
    await expect.poll(() => taken(page).evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(width)
    await camera(page).getByRole("button", { name: "Save to gallery" }).click()
    await expect(shutter(page)).toBeEnabled()
  }
  await page.keyboard.press("Escape")
  await expect(camera(page)).toHaveCount(0)
  await expect.poll(() => camerasOn(page)).toEqual(["video ended"])
  await expect(tiles(page)).toHaveCount(2)
  expect(uploads).toHaveLength(2)

  await page.reload()
  await tiles(page).first().click()
  await expect.poll(() => page.getByRole("dialog").getByRole("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(width)
})

test("the timer counts down for the time that was chosen, and can be stopped", async ({ page, context }) => {
  await context.grantPermissions(["camera"])
  await register(page, newUser())
  await openCamera(page)
  const timer = camera(page).getByRole("timer")
  await expect(camera(page).getByRole("button", { name: "Right away" })).toHaveAttribute("aria-pressed", "true")

  await camera(page).getByRole("button", { name: "10 s" }).click()
  await shutter(page).click()
  await expect(timer).toHaveText("10")
  await expect(timer).toHaveText("9")
  await camera(page).getByRole("button", { name: "Stop the timer" }).click()
  await expect(timer).toHaveCount(0)

  await camera(page).getByRole("button", { name: "3 s", exact: true }).click()
  const start = Date.now()
  await shutter(page).click()
  await expect(timer).toHaveText("3")
  await expect(taken(page)).toBeVisible()
  expect(Date.now() - start).toBeGreaterThan(2_800)
  expect(Date.now() - start).toBeLessThan(5_000)

  // The choice is still there when the camera is opened again.
  await page.keyboard.press("Escape")
  await expect(camera(page)).toHaveCount(0)
  await page.getByRole("main").getByRole("button", { name: "Take a photo" }).click()
  await expect(camera(page).getByRole("button", { name: "3 s", exact: true })).toHaveAttribute("aria-pressed", "true")
})

test("another camera can be chosen, and the first one goes off", async ({ page, context }) => {
  await context.grantPermissions(["camera"])
  await watchCameras(page)
  await register(page, newUser())
  await openCamera(page)
  const choice = camera(page).getByRole("combobox", { name: "Camera" })
  await expect(choice.getByRole("option")).toHaveCount(2)
  const second = await choice.getByRole("option").nth(1).getAttribute("value")
  await choice.selectOption(second)
  await expect(shutter(page)).toBeEnabled()
  await expect(choice).toHaveValue(second!)
  expect(await camerasOn(page)).toEqual(["video ended", "video live"])
})

test("says what to do when the camera is not allowed or is missing", async ({ page, context }) => {
  await context.clearPermissions()
  await register(page, newUser())
  await page.goto("/gallery")
  await page.getByRole("main").getByRole("button", { name: "Take a photo" }).click()
  await expect(camera(page).getByRole("alert")).toContainText("The camera is not allowed")
  await context.grantPermissions(["camera"])
  await camera(page).getByRole("button", { name: /again|retry/i }).click()
  await expect(shutter(page)).toBeEnabled()
  await page.keyboard.press("Escape")

  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("none", "NotFoundError"))
  })
  await page.getByRole("main").getByRole("button", { name: "Take a photo" }).click()
  await expect(camera(page).getByRole("alert")).toContainText("No camera was found")
})

test("a countdown ends when the camera is lost, and does not go on when it is opened again", async ({ page, context }) => {
  await context.grantPermissions(["camera"])
  await watchCameras(page)
  await register(page, newUser())
  await openCamera(page)
  await camera(page).getByRole("button", { name: "10 s" }).click()
  await shutter(page).click()
  await expect(camera(page).getByRole("timer")).toHaveText("9")

  // As if it was unplugged: the browser says so only when it was not the page that stopped it.
  await page.evaluate(() => {
    const [track] = (window as unknown as { opened: MediaStreamTrack[] }).opened
    track.stop()
    track.dispatchEvent(new Event("ended"))
  })
  await expect(camera(page).getByRole("alert")).toContainText("No camera was found")
  await camera(page).getByRole("button", { name: /again|retry/i }).click()
  // While it counts, this button is "Stop the timer".
  await expect(shutter(page)).toBeEnabled()
  await expect(camera(page).getByRole("timer")).toHaveCount(0)
  await expect(taken(page)).toHaveCount(0)
})

test("the camera fits a phone in every language, light and dark", async ({ page, context }) => {
  await context.grantPermissions(["camera"])
  await page.setViewportSize({ width: 375, height: 812 })
  await register(page, newUser())
  for (const [locale, mode, palette] of [["", "dark", "terra"], ["/lo", "light", "ocean"], ["/th", "light", "terra"], ["/zh", "dark", "ocean"]] as const) {
    await page.evaluate(([m, p]) => {
      document.cookie = `palette=${p};path=/`
      localStorage.setItem("palette", p!)
      localStorage.setItem("mode", m!)
    }, [mode, palette])
    await page.goto(`${locale}/gallery`)
    await page.getByRole("main").getByRole("button").first().click()
    const dialog = page.getByRole("dialog")
    const button = dialog.locator("button.size-16")
    await expect(button).toBeEnabled()
    await expect(button).toBeInViewport({ ratio: 0.99 })
    await expect(dialog.getByRole("combobox")).toBeInViewport({ ratio: 0.99 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/camera-phone${locale.replace("/", "-")}.png` })
    await button.click()
    await expect(dialog.getByRole("img")).toBeVisible()
  }
})
