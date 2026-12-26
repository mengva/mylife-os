import { describe, expect, it } from "bun:test"
import { LOCALES } from "@workspace/shared/locale/common"
import { EMOJI_CATEGORIES } from "./mood-catalog"
import { MOODS } from "./mood-items"

const SCRIPTS = { lo: /\p{Script=Lao}/u, th: /\p{Script=Thai}/u, zh: /\p{Script=Han}/u }

describe("emoji names", () => {
  it("exist in every language, in its own script", () => {
    const problems: string[] = []
    for (const { key, label } of [...EMOJI_CATEGORIES, ...MOODS]) {
      expect(Object.keys(label).sort()).toEqual([...LOCALES].sort())
      for (const [locale, pattern] of Object.entries(SCRIPTS)) {
        if (!pattern.test(label[locale as keyof typeof SCRIPTS])) problems.push(`${locale} ${key}`)
      }
    }
    expect(problems).toEqual([])
  })
})
