import { describe, expect, it } from "bun:test"
import { insertEmoji, isLargeEmojiMessage } from "./conversations.emoji"
import { EMOJI_CATEGORIES } from "./data/emoji-catalog"

const catalog: string[] = EMOJI_CATEGORIES.flatMap((category) => category.emojis)

describe("isLargeEmojiMessage", () => {
  it("accepts one to three emoji", () => {
    for (const text of ["😀", "😀😂", "😀 😂 ❤️", "👍🏽", "👨‍👩‍👧‍👦", "❤️‍🔥", "🏳️‍🌈", "👩🏽‍⚕️", "🇱🇦🇹🇭🇻🇳", "1️⃣"]) {
      expect(isLargeEmojiMessage(text)).toBe(true)
    }
  })

  it("refuses text, numbers, more than three emoji and empty content", () => {
    for (const text of ["", " ", "hi 😀", "😀ສະບາຍດີ", "123", "#", "©", "😀😀😀😀", "🇱🇦🇹🇭🇻🇳🇱🇦"]) {
      expect(isLargeEmojiMessage(text)).toBe(false)
    }
  })
})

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

describe("emoji catalog", () => {
  it("has no duplicates", () => {
    expect(new Set(catalog).size).toBe(catalog.length)
  })

  it("contains only emoji", () => {
    for (const emoji of catalog) {
      expect(isLargeEmojiMessage(emoji)).toBe(true)
    }
  })
})
