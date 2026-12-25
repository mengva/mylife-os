import { describe, expect, it } from "bun:test"
import { MOODS } from "./data/mood-items"
import { countWords } from "./journal.utils"

describe("countWords", () => {
    it("counts words separated by spaces and new lines", () => {
        expect(countWords("")).toBe(0)
        expect(countWords("  \n ")).toBe(0)
        expect(countWords(" A good\nday  today ")).toBe(4)
        expect(countWords("ມື້ນີ້ ມ່ວນຫຼາຍ")).toBe(2)
    })

    it("does not count emoji", () => {
        expect(countWords("😀 😂 ❤️")).toBe(0)
        expect(countWords("👍🏽 👨‍👩‍👧‍👦 🏳️‍🌈 🇱🇦 1️⃣")).toBe(0)
        expect(countWords("Good day 😀🎉")).toBe(2)
        expect(countWords("ມ່ວນຫຼາຍ😀")).toBe(1)
    })

    it("still counts numbers", () => {
        expect(countWords("ran 5 km")).toBe(3)
    })

    it("does not count any emoji of the picker", () => {
        for (const { emoji } of MOODS) expect(countWords(emoji)).toBe(0)
    })
})
