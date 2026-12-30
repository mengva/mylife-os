import type { Page } from "@playwright/test"
import { PALETTES } from "../../mylife-os-web/theme/palettes"
import { addTransaction, createAccount } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

// Text needs a contrast of 4.5 to 1, and large text 3 to 1. palettes.test.ts checks the colors themselves; this
// looks at what the pages make of them.

const PAGES = ["/dashboard", "/finance/transactions", "/finance/accounts", "/daily-life/journal"]

/** The texts that are too weak, e.g. "Coffee: 2.91". */
const findWeakTexts = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    type Color = [number, number, number, number]
    // The browser writes colors in several ways, so it paints them and the test reads the result.
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
    const read = (color: string): Color => {
      canvas.clearRect(0, 0, 1, 1)
      canvas.fillStyle = color
      canvas.fillRect(0, 0, 1, 1)
      const [r, g, b, alpha] = canvas.getImageData(0, 0, 1, 1).data
      return [r!, g!, b!, alpha! / 255]
    }
    const paint = ([r, g, b, alpha]: Color, under: Color): Color => {
      const blend = (top: number, below: number) => top * alpha + below * (1 - alpha)
      return [blend(r, under[0]), blend(g, under[1]), blend(b, under[2]), 1]
    }
    const luminance = (color: Color) => {
      const [r, g, b] = color.map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
    }
    const variable = (name: string) => read(getComputedStyle(document.documentElement).getPropertyValue(name)).join()
    // Known, in docs/ui/ACCESSIBILITY-STANDARD.md: white on the brand color, and the less important text.
    const [brand, muted] = [variable("--p-brand"), variable("--p-muted")]

    const weak: string[] = []
    for (const element of document.querySelectorAll<HTMLElement>("body *")) {
      const text = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent!.trim()).join("")
      if (!text || !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      if (element.closest(":disabled, .sr-only") || element.getBoundingClientRect().width < 2) continue

      const layers: Color[] = []
      let hasPicture = false
      for (let box: HTMLElement | null = element; box; box = box.parentElement) {
        const style = getComputedStyle(box)
        hasPicture ||= style.backgroundImage !== "none"
        layers.unshift(read(style.backgroundColor))
        if (layers[0]![3] === 1) break
      }
      const ground = layers.reduce((under, layer) => paint(layer, under), [255, 255, 255, 1] as Color)
      const { color, fontSize, fontWeight } = getComputedStyle(element)
      if (hasPicture || ground.join() === brand || read(color).join() === muted) continue

      const [light, dark] = [luminance(paint(read(color), ground)), luminance(ground)].sort((a, b) => b - a)
      const ratio = (light! + 0.05) / (dark! + 0.05)
      const size = parseFloat(fontSize)
      const isLarge = size >= 24 || (size >= 18.66 && Number(fontWeight) >= 700)
      if (ratio < (isLarge ? 3 : 4.5)) weak.push(`${text.slice(0, 30)}: ${ratio.toFixed(2)}`)
    }
    return weak
  })

test("text can be read in every palette, light and dark", async ({ page }) => {
  test.setTimeout(120_000)
  await register(page, newUser())
  await page.goto("/finance/accounts")
  await createAccount(page, { name: "Wallet", opening: 500 })
  await page.goto("/finance/transactions")
  await addTransaction(page, { type: "Income", amount: 900, note: "Salary" })
  await addTransaction(page, { type: "Expense", amount: 45, note: "Coffee" })

  const problems: string[] = []
  for (const path of PAGES) {
    await page.goto(path)
    await page.waitForLoadState("networkidle")
    // Without the slow change of colors, and with all of a page that fades in.
    await page.addStyleTag({ content: "* { transition: none !important; animation: none !important }" })
    for (const palette of Object.keys(PALETTES)) {
      for (const mode of ["light", "dark"]) {
        await page.evaluate(([name, theme]) => {
          document.cookie = `palette=${name};path=/`
          localStorage.setItem("mode", theme!)
          // The script in the page that sets the colors before React starts.
          const script = [...document.scripts].find(({ text }) => text.includes("--p-brand-foreground"))!
          new Function(script.text)()
        }, [palette, mode])
        await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${mode}\\b`))
        await expect(page.locator("html")).toHaveAttribute("data-palette", palette)
        problems.push(...(await findWeakTexts(page)).map((text) => `${path}, ${palette}, ${mode}: ${text}`))
      }
    }
  }
  expect(problems).toEqual([])
})
