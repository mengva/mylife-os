import { describe, expect, it } from "bun:test"
import { isLargeEmojiMessage } from "./conversations.emoji"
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
