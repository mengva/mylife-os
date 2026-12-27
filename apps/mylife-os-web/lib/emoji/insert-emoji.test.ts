import { describe, expect, it } from "bun:test"
import { insertEmoji } from "./insert-emoji"

describe("insertEmoji", () => {
  it("inserts at the caret and moves it after the emoji", () => {
    expect(insertEmoji("ab", "😀", { start: 1, end: 1 }, 10)).toEqual({ value: "a😀b", caret: 3 })
  })

  it("replaces the selected text", () => {
    expect(insertEmoji("hello", "❤️", { start: 0, end: 5 }, 5)).toEqual({ value: "❤️", caret: 2 })
  })

  it("refuses to pass the maximum length", () => {
    expect(insertEmoji("abc", "😀", { start: 3, end: 3 }, 4)).toBeNull()
  })
})
