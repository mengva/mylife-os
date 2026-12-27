import { describe, expect, it } from "bun:test"
import { join } from "node:path"
import { Glob } from "bun"
import { LOCALES, type Locale } from "@workspace/shared/locale/common"
import { i18nResources } from "./resources"

// The page only carries the texts of the current language, so a text that is missing there would
// show its key. Every file on disk is read, so a new file or key is checked without touching this test.

const LOCALES_DIR = join(import.meta.dir, "../../locales")
const namespacesOf = (locale: Locale) =>
  [...new Glob("**/*.json").scanSync(join(LOCALES_DIR, locale))].map((file) => file.replaceAll("\\", "/").replace(/\.json$/, "")).sort()

/** { a: { b: ["x"] } } -> { "a.b.0": "x" } */
const flatten = (value: unknown, prefix = ""): Record<string, string> =>
  typeof value === "string"
    ? { [prefix]: value }
    : Object.assign({}, ...Object.entries(value as object).map(([key, child]) => flatten(child, prefix ? `${prefix}.${key}` : key)))

/** "1 song" / "2 songs": Lao, Thai and Chinese have one form, so i18next never asks for `_one` there. */
const isNeeded = (locale: Locale, key: string) =>
  !key.endsWith("_one") || new Intl.PluralRules(locale).resolvedOptions().pluralCategories.includes("one")

const placeholders = (text: string) => (text.match(/\{\{\w+\}\}/g) ?? []).sort().join()

const SCRIPTS = { lo: /\p{Script=Lao}/u, th: /\p{Script=Thai}/u, zh: /\p{Script=Han}/u }
/** A language is written in its own script here, whatever the UI language is. */
const isLanguageName = (namespace: string, key: string) => namespace === "settings/preferences" && key.startsWith("language.")

describe("translations", () => {
  const namespaces = namespacesOf("en")

  it("registers every file of every language under its path", () => {
    expect(namespaces.length).toBeGreaterThanOrEqual(45)
    for (const locale of LOCALES) {
      expect(namespacesOf(locale)).toEqual(namespaces)
      expect(Object.keys(i18nResources[locale]).sort()).toEqual(namespaces)
    }
  })

  it("registers each file in its own language and place", async () => {
    for (const locale of LOCALES) {
      for (const namespace of namespaces) {
        const file = await Bun.file(join(LOCALES_DIR, locale, `${namespace}.json`)).json()
        expect((i18nResources[locale] as Record<string, unknown>)[namespace]).toEqual(file)
      }
    }
  })

  for (const locale of LOCALES) {
    it(`${locale}: has every text, with the same placeholders and in its own script`, () => {
      const problems: string[] = []
      for (const namespace of namespaces) {
        const english = flatten((i18nResources.en as Record<string, unknown>)[namespace])
        const texts = flatten((i18nResources[locale] as Record<string, unknown>)[namespace])
        for (const key of Object.keys(english)) if (!(key in texts) && isNeeded(locale, key)) problems.push(`${namespace} ${key} is missing`)
        for (const [key, text] of Object.entries(texts)) {
          if (!(key in english)) problems.push(`${namespace} ${key} is not in English`)
          if (!text.trim()) problems.push(`${namespace} ${key} is empty`)
          if (placeholders(text) !== placeholders(english[key] ?? "")) problems.push(`${namespace} ${key} has other placeholders: ${text}`)
          if (isLanguageName(namespace, key)) continue
          for (const [script, pattern] of Object.entries(SCRIPTS)) {
            if (script !== locale && pattern.test(text)) problems.push(`${namespace} ${key} contains ${script} text: ${text}`)
          }
        }
      }
      expect(problems).toEqual([])
    })
  }

  it("has few texts that are the same as in English (names, examples, numbers)", () => {
    for (const locale of ["lo", "th", "zh"] as const) {
      const same = namespaces.flatMap((namespace) => {
        const english = flatten((i18nResources.en as Record<string, unknown>)[namespace])
        const texts = flatten((i18nResources[locale] as Record<string, unknown>)[namespace])
        return Object.keys(texts).filter((key) => texts[key] === english[key] && !SCRIPTS[locale].test(texts[key]!)).map((key) => `${namespace} ${key}: ${texts[key]}`)
      })
      expect(same.length).toBeLessThan(30)
    }
  })
})
