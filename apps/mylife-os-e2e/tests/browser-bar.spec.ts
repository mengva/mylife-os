import type { Page } from "@playwright/test"
import { PALETTES } from "../../mylife-os-web/theme/palettes"
import { expect, test } from "./helpers/test"

// The bar of the browser on a phone takes the color of the page: the browser uses the first `theme-color`
// that fits the device.

const colors = (page: Page) =>
  page.evaluate(() => {
    const choices = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')]
    const bar = choices.find(({ media }) => !media || matchMedia(media).matches)?.content
    // Through a style, so that both are written the same way.
    const probe = document.body.appendChild(document.createElement("i"))
    probe.style.color = bar ?? ""
    const [barColor, pageColor] = [getComputedStyle(probe).color, getComputedStyle(document.body).backgroundColor]
    probe.remove()
    return { bar: bar ? barColor : "none", page: pageColor }
  })

async function expectSameColor(page: Page, when: string): Promise<string> {
  await expect
    .poll(async () => {
      const { bar, page: background } = await colors(page)
      return bar === background ? "same" : `bar ${bar}, page ${background}`
    }, { message: when, timeout: 5000 })
    .toBe("same")
  return (await colors(page)).bar
}

for (const device of ["light", "dark"] as const) {
  test(`the browser bar has the color of the page on a ${device} device, in every palette`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: device })
    await page.goto("/login")
    const seen = new Set<string>()
    for (const palette of Object.keys(PALETTES)) {
      for (const mode of ["light", "dark"]) {
        await page.evaluate(([name, theme]) => {
          document.cookie = `palette=${name};path=/`
          localStorage.setItem("mode", theme!)
        }, [palette, mode])
        await page.reload()
        await page.waitForLoadState("networkidle")
        seen.add(await expectSameColor(page, `${palette}, ${mode}`))
      }
    }
    // Each palette has a light and a dark color of its own.
    expect(seen.size).toBe(Object.keys(PALETTES).length * 2)
  })
}

test("the browser bar follows the palette, the theme, the device and the page", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" })
  await page.goto("/login")
  await page.waitForLoadState("networkidle")
  const first = await expectSameColor(page, "at first")

  await page.getByRole("button", { name: /^Palette/ }).click()
  await page.getByRole("menuitem").filter({ hasText: /ocean/i }).click()
  await expect(page.locator("html")).toHaveAttribute("data-palette", "ocean")
  const ocean = await expectSameColor(page, "another palette")
  expect(ocean).not.toBe(first)

  await page.getByRole("button", { name: /^Theme/ }).click()
  await page.getByRole("menuitem").filter({ hasText: "Auto" }).click()
  await expect(page.locator("html")).toHaveClass(/\blight\b/)
  const light = await expectSameColor(page, "the theme of a light device")
  expect(light).not.toBe(ocean)
  await page.emulateMedia({ colorScheme: "dark" })
  await expect(page.locator("html")).toHaveClass(/\bdark\b/)
  expect(await expectSameColor(page, "the device became dark")).toBe(ocean)

  await page.getByRole("link", { name: /create|sign up|register/i }).first().click()
  await expect(page).toHaveURL(/\/register$/)
  expect(await expectSameColor(page, "another page")).toBe(ocean)

  // The palette a new user has, on a dark device: the case where React once took the element for its own.
  await page.getByRole("button", { name: /^Palette/ }).click()
  await page.getByRole("menuitem").filter({ hasText: /terra/i }).click()
  await expect(page.locator("html")).toHaveAttribute("data-palette", "terra")
  await page.reload()
  await page.waitForLoadState("networkidle")
  await page.getByRole("link", { name: "Sign in", exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  await expectSameColor(page, "another page after a reload")
  await expect(page.locator('meta[name="theme-color"]')).toHaveCount(1)
})
