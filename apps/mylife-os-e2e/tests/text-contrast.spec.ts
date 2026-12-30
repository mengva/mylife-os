import type { Locator, Page } from "@playwright/test"
import { PALETTES } from "../../mylife-os-web/theme/palettes"
import { composer, openChatBetween, sendButton } from "./helpers/chat"
import { addTransaction, createAccount, transactionRow } from "./helpers/finance"
import { breakAnswer } from "./helpers/network"
import { createPlaylist, createSongWithAudio, listenedTo, openSong, playInLibrary } from "./helpers/music"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

// Text needs a contrast of 4.5 to 1, and large text 3 to 1. palettes.test.ts checks the colors themselves; this
// looks at what the pages make of them.

const PAGES = ["/dashboard", "/finance/transactions", "/finance/accounts", "/daily-life/journal", "/music/library"]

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

    const weak: string[] = []
    for (const element of document.querySelectorAll<HTMLElement>("body *")) {
      const text = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent!.trim()).join("")
      if (!text || !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      if (element.closest(":disabled, .sr-only") || element.getBoundingClientRect().width < 2) continue

      const layers: Color[] = []
      let hasPicture = false
      let brightness = 1
      for (let box: HTMLElement | null = element; box; box = box.parentElement) {
        const style = getComputedStyle(box)
        hasPicture ||= style.backgroundImage !== "none"
        brightness *= Number(/brightness\(([\d.]+)\)/.exec(style.filter)?.[1] ?? 1)
        layers.unshift(read(style.backgroundColor))
        if (layers[0]![3] === 1) break
      }
      const ground = layers.reduce((under, layer) => paint(layer, under), [255, 255, 255, 1] as Color)
      const { color, fontSize, fontWeight } = getComputedStyle(element)
      if (hasPicture) continue

      const [light, dark] = [paint(read(color), ground), ground]
        .map((shown) => luminance(shown.map((value) => Math.min(255, value * brightness)) as Color))
        .sort((a, b) => b - a)
      const ratio = (light! + 0.05) / (dark! + 0.05)
      const size = parseFloat(fontSize)
      const isLarge = size >= 24 || (size >= 18.66 && Number(fontWeight) >= 700)
      if (ratio < (isLarge ? 3 : 4.5)) weak.push(`${text.slice(0, 30)}: ${ratio.toFixed(2)}`)
    }
    return weak
  })

/** Shows the open page in every palette, light and dark, and says which texts are too weak. */
async function weakTextsInEveryPalette(page: Page, where: string): Promise<string[]> {
  // Without the slow change of colors, and with all of a page that fades in.
  await page.addStyleTag({ content: "* { transition: none !important; animation: none !important }" })
  const problems: string[] = []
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
      problems.push(...(await findWeakTexts(page)).map((text) => `${where}, ${palette}, ${mode}: ${text}`))
    }
  }
  return problems
}

/** Collects the texts that are too weak while the mouse is over something. */
function hoverCheck(page: Page) {
  const problems: string[] = []
  const hover = async (target: Locator, name: string) => {
    await page.waitForLoadState("networkidle")
    await target.hover()
    problems.push(...(await weakTextsInEveryPalette(page, name)))
    // Still there: nothing else came between the mouse and it.
    expect(await target.evaluate((element) => element.matches(":hover")), name).toBe(true)
  }
  return { problems, hover }
}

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
    problems.push(...(await weakTextsInEveryPalette(page, path)))
  }
  expect(problems).toEqual([])
})

test("a button can still be read under the mouse", async ({ page }) => {
  test.setTimeout(120_000)
  await register(page, newUser())
  await page.goto("/finance/accounts")
  await createAccount(page, { name: "Wallet", opening: 500 })
  await page.goto("/finance/transactions")
  await addTransaction(page, { type: "Expense", amount: 45, note: "Coffee" })

  const { problems, hover } = hoverCheck(page)
  await hover(page.getByRole("main").getByRole("button", { name: "New transaction" }), "main button")
  await hover(page.getByRole("banner").getByRole("link", { name: "New transaction" }), "button in the top bar")
  await transactionRow(page, "Coffee").getByRole("button", { name: "Delete" }).click()
  await hover(page.getByRole("alertdialog").or(page.getByRole("dialog")).getByRole("button", { name: "Delete" }), "delete button")
  await page.goto("/music/library")
  await hover(page.getByRole("main").getByRole("button", { pressed: false }).filter({ hasText: /\d/ }).first(), "music filter")
  await page.goto("/daily-life/journal")
  await hover(page.getByRole("main").getByRole("button", { name: "Write today" }), "button of the journal")
  expect(problems).toEqual([])
})

test("a highlighted playlist, version or upload box can be read", async ({ page }) => {
  test.setTimeout(120_000)
  await register(page, newUser())
  await createSongWithAudio(page, "Long song", 60)
  const main = page.getByRole("main")
  const { problems, hover } = hoverCheck(page)
  await hover(main.getByRole("button", { name: /\d+ MB/ }), "upload box")

  await createPlaylist(page, "Evening", ["Long song"])
  await hover(main.getByRole("button", { name: /^Evening/ }), "playlist")
  await hover(main.getByRole("listitem").filter({ hasText: "Long song" }), "track of a playlist")
  await page.goto("/music/versions")
  await hover(main.getByRole("button", { name: /Long song\s*1 version/ }), "song with versions")

  await page.goto("/music/songs")
  await (await openSong(page, "Long song")).getByRole("button", { name: "Save to playlist" }).click()
  await hover(page.getByRole("dialog").last().getByRole("button", { name: /^Evening/ }), "playlist to save to")
  expect(problems).toEqual([])
})

test("a highlighted folder, song or listen can be read", async ({ page }) => {
  test.setTimeout(120_000)
  await register(page, newUser())
  await createSongWithAudio(page, "Long song", 60)
  const main = page.getByRole("main")
  const { problems, hover } = hoverCheck(page)
  await page.goto("/music/songs")
  await page.getByRole("button", { name: "New folder" }).click()
  const folders = page.getByRole("dialog", { name: "Folders" })
  await folders.getByRole("button", { name: "New folder" }).click()
  await folders.getByLabel("Folder name").fill("Pop")
  await folders.getByRole("button", { name: "Create" }).click()
  await hover(folders.getByRole("listitem").filter({ hasText: "Pop" }), "folder")
  await page.keyboard.press("Escape")
  await main.getByRole("button", { name: "Import" }).first().click()
  await hover(page.getByRole("dialog").getByRole("button", { name: /\d+ MB/ }), "import box")

  // The song that plays is always highlighted, also without the mouse.
  await playInLibrary(page, "Long song")
  await page.mouse.move(0, 0)
  problems.push(...(await weakTextsInEveryPalette(page, "song that plays")))
  await listenedTo(page, 6)
  await page.goto("/music/history")
  await hover(main.getByRole("listitem").filter({ hasText: "Long song" }), "history")
  expect(problems).toEqual([])
})

test("a new message in the notifications can be read under the mouse", async ({ page, newBrowser }) => {
  test.setTimeout(120_000)
  const friendPage = await newBrowser()
  const friend = newUser("Anna")
  await register(page, newUser())
  await register(friendPage, friend)
  await openChatBetween(page, friendPage, friend)
  await page.goto("/dashboard")
  await composer(friendPage).fill("Hello")
  await sendButton(friendPage).click()
  await page.getByRole("button", { name: /^Notifications, / }).click()

  const { problems, hover } = hoverCheck(page)
  await hover(page.getByRole("dialog").getByRole("link", { name: /Anna Tester/ }), "notification")
  expect(problems).toEqual([])
})

test("the links of the page for a wrong address and the page for an error can be read under the mouse", async ({ page }) => {
  test.setTimeout(120_000)
  const { problems, hover } = hoverCheck(page)
  await page.goto("/no-such-page")
  await hover(page.getByRole("navigation", { name: "Quick links" }).getByRole("link").first(), "quick link")

  await register(page, newUser())
  // An answer the menu cannot show breaks the whole screen, not only the page.
  await breakAnswer(page, "app.chat.conversations.list")
  await page.goto("/dashboard")
  await hover(page.getByRole("button", { name: "Copy" }), "button of the error page")
  expect(problems).toEqual([])
})
