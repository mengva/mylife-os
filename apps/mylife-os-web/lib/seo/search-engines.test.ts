import { afterEach, describe, expect, it, mock } from "bun:test"
import { join } from "node:path"
import { Glob } from "bun"
import type { Metadata } from "next"
import { LOCALES, type Locale } from "@workspace/shared/locale/common"
import { LOCALE_COOKIE } from "@/lib/i18n/languages"

// The metadata of a page reads the language from the cookie of the request. There is no request here.
let language: Locale = "en"
void mock.module("next/headers", () => ({
  cookies: () => Promise.resolve({ get: (name: string) => (name === LOCALE_COOKIE ? { value: language } : undefined) }),
}))

const { GET: llmsText } = await import("@/app/llms.txt/route")
const { default: robots } = await import("@/app/robots")
const { default: sitemap } = await import("@/app/sitemap")
const { createPageMetadata, createRootMetadata } = await import("./metadata")
const { SEO_TEXT, absoluteUrl, getSiteUrl } = await import("./site")

const APP = join(import.meta.dir, "../../app")
const files = [...new Glob("**/page.tsx").scanSync(APP)].map((file) => file.replaceAll("\\", "/")).sort()
const pathOf = (file: string) => `/${file.replace(/\(\w+\)\//g, "").replace(/\/?page\.tsx$/, "")}`

/** The owner decided this: only these pages may be found. */
const FOUND = ["/", "/login"]
const memberFolders = [...new Set(files.filter((file) => file.startsWith("(protected)/")).map((file) => `/${file.split("/")[1]}`))]

/** Every page for guests, with the arguments it gives to `createPageMetadata`. */
const guestPages = await Promise.all(
  files
    .filter((file) => !file.startsWith("(protected)/"))
    .map(async (file) => {
      const [, page, path, rest] = /return createPageMetadata\("(\w+)", \{ path: "([^"]+)"(.*?) \}\)/.exec(await Bun.file(join(APP, file)).text()) ?? []
      return { address: pathOf(file), page: page as keyof typeof SEO_TEXT.en.pages, path: path!, index: !rest?.includes("index: false") }
    })
)

const isIndexed = ({ robots }: Metadata) => typeof robots !== "object" || robots?.index !== false

afterEach(() => {
  language = "en"
})

describe("what search engines may find", () => {
  it("is the home page and the sign-in page, and nothing else", () => {
    expect(sitemap().map(({ url }) => url)).toEqual(FOUND.map((path) => absoluteUrl(path)))
    expect(guestPages.flatMap(({ address, index }) => (index ? [address] : [])).sort()).toEqual(FOUND)
  })

  it("every page for guests says its own address, and whether it may be found", async () => {
    expect(guestPages.length).toBeGreaterThanOrEqual(6)
    for (const { address, page, path, index } of guestPages) {
      expect(path).toBe(address)
      const metadata = await createPageMetadata(page, { path, index })
      expect(metadata.alternates?.canonical).toBe(address)
      expect(isIndexed(metadata)).toBe(FOUND.includes(address))
    }
    expect(isIndexed(await createRootMetadata())).toBe(true)
  })

  it("every folder for members is closed, for every crawler", async () => {
    expect(memberFolders.length).toBeGreaterThanOrEqual(10)
    const rules = [robots().rules].flat()
    expect(rules.map(({ userAgent }) => userAgent)).toContain("*")
    for (const { disallow } of rules) {
      const closed = [disallow ?? []].flat()
      expect(closed).toEqual(expect.arrayContaining([...memberFolders, "/api/"]))
      for (const { address } of guestPages) expect(closed.filter((path) => address.startsWith(path))).toEqual([])
    }
    expect(robots().sitemap).toBe(absoluteUrl("/sitemap.xml"))

    const layout = await Bun.file(join(APP, "(protected)/layout.tsx")).text()
    expect(layout).toContain("robots: { index: false, follow: false, googleBot: { index: false, follow: false } }")
  })
})

describe("titles and descriptions of the pages for guests", () => {
  it("are there in every language, and different for each page", async () => {
    for (const text of ["title", "description"] as const) {
      const seen: string[] = []
      for (language of LOCALES) {
        for (const { page, path } of guestPages) {
          const metadata = await createPageMetadata(page, { path })
          const shown = [metadata[text], metadata.openGraph?.[text], metadata.twitter?.[text]].map((value) =>
            typeof value === "object" && value && "absolute" in value ? value.absolute : value
          )
          for (const value of shown) expect(value).toStartWith(SEO_TEXT[language].pages[page][text])
          seen.push(shown[0] as string)
        }
      }
      expect(seen.every((value) => value.trim().length > 0)).toBe(true)
      expect(new Set(seen).size).toBe(guestPages.length * LOCALES.length)
    }
  })
})

describe("the summary for AI assistants", () => {
  it("names every part of the app, and says that it is private", async () => {
    const text = await llmsText().text()
    const modules = text.slice(text.indexOf("## Modules"), text.indexOf("## Public pages"))
    for (const name of ["Finance", "Daily life", "Personal growth", "Music", "Gallery", "Chat", "Reports"]) {
      expect(modules).toContain(`- **${name}**: `)
    }
    const privateParts = /The workspace \((.*)\) is private/.exec(text)?.[1]?.split(", ") ?? []
    expect(privateParts.sort()).toEqual(memberFolders.map((path) => path.slice(1).replaceAll("-", " ")).sort())
    for (const path of FOUND) expect(text).toContain(`](${absoluteUrl(path)})`)
  })
})

describe("the address of the site", () => {
  const set = (value: string) => {
    process.env.NEXT_PUBLIC_SITE_URL = value
  }
  afterEach(() => set(""))

  it("is the one that is set, in the sitemap, robots.txt and the summary", async () => {
    set("https://mylifeos.example")
    expect(sitemap().map(({ url }) => url)).toEqual(["https://mylifeos.example/", "https://mylifeos.example/login"])
    expect(robots().host).toBe("https://mylifeos.example")
    expect(await llmsText().text()).toContain("(https://mylifeos.example/login)")
    expect(String((await createRootMetadata()).metadataBase)).toBe("https://mylifeos.example/")
  })

  it("is this computer when it is missing or not an address: the build warns and does not stop", () => {
    for (const value of ["", " ", "mylifeos.example", "mylifeos.example:443", "ftp://mylifeos.example"]) {
      set(value)
      expect(getSiteUrl().origin).toBe("http://localhost:3000")
      expect(absoluteUrl("/login")).toBe("http://localhost:3000/login")
    }
  })
})
