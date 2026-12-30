import { describe, expect, it } from "bun:test"
import { savedAppearance } from "./saved-appearance"

const updatedAt = "2026-12-30T00:00:00.000Z"

describe("savedAppearance", () => {
  it("gives the saved language and theme", () => {
    expect(savedAppearance({ locale: "th", theme: "LIGHT", updatedAt })).toEqual({ locale: "th", theme: "light" })
    expect(savedAppearance({ locale: "zh", theme: "SYSTEM", updatedAt })).toEqual({ locale: "zh", theme: "system" })
  })

  it("gives nothing when the user never saved: the answer has only defaults", () => {
    expect(savedAppearance({ locale: "lo", theme: "SYSTEM", updatedAt: null })).toEqual({})
  })

  it("leaves out an old value that is no option now, and keeps the other one", () => {
    expect(savedAppearance({ locale: "fr", theme: "DARK", updatedAt })).toEqual({ locale: undefined, theme: "dark" })
    expect(savedAppearance({ locale: "lo", theme: "blue", updatedAt })).toEqual({ locale: "lo", theme: undefined })
  })
})
