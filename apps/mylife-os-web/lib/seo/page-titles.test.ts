import { describe, expect, it } from "bun:test"
import { join } from "node:path"
import { Glob } from "bun"
import { LOCALES } from "@workspace/shared/locale/common"
import { memberPageTitle } from "./metadata"

const MEMBER_PAGES = join(import.meta.dir, "../../app/(protected)")

/** "/finance/accounts" -> its page.tsx. A page that only leads to another one shows no title. */
const pages = new Map(
  await Promise.all(
    [...new Glob("**/page.tsx").scanSync(MEMBER_PAGES)].map(
      async (file) => [`/${file.replaceAll("\\", "/").replace(/\/page\.tsx$/, "")}`, await Bun.file(join(MEMBER_PAGES, file)).text()] as const
    )
  )
)
for (const [path, source] of pages) if (source.includes("redirect(")) pages.delete(path)

describe("titles of the pages for members", () => {
  it("every page asks for the title of its own address", () => {
    expect(pages.size).toBeGreaterThanOrEqual(36)
    for (const [path, source] of pages) {
      expect({ path, hasTitle: source.includes(`generateMetadata = memberPageMetadata("${path}")`) }).toEqual({ path, hasTitle: true })
    }
  })

  it("no two pages have the same title, in any language", () => {
    for (const locale of LOCALES) {
      const titles = [...pages.keys()].map((path) => memberPageTitle(path, locale))
      expect(titles.filter((title, index) => titles.indexOf(title) !== index)).toEqual([])
    }
  })

  it("takes the title from the menu, in the language of the reader", () => {
    expect(LOCALES.map((locale) => memberPageTitle("/finance/accounts", locale)).sort()).toEqual(["Accounts", "ບັນຊີ", "บัญชี", "账户"].sort())
    expect(() => memberPageTitle("/no-such-page", "en")).toThrow("/no-such-page")
  })
})
