import { describe, expect, it } from "bun:test"
import { MOODS } from "./data/mood-items"
import type { JournalEntry } from "./journal.types"
import { countWords, journalDayState } from "./journal.utils"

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

describe("journalDayState", () => {
    const entry: JournalEntry = { id: "1", mood: null, title: "", content: "A day", high: "", grat: "", less: "" }
    const empty = { entry: null, mood: null, moodLoading: false, fetching: false, failed: false }

    it("lets a new entry be saved when the server said that the day is empty", () => {
        expect(journalDayState(empty)).toEqual({ failed: false, canSave: true })
        expect(journalDayState({ ...empty, mood: "VERY_HAPPY" }).canSave).toBe(true)
    })

    it("does not save over a day that is not known", () => {
        expect(journalDayState({ ...empty, entry: undefined, fetching: true }).canSave).toBe(false)
        expect(journalDayState({ ...empty, entry: undefined, failed: true })).toEqual({ failed: true, canSave: false })
    })

    it("does not trust an old answer that the day is empty", () => {
        expect(journalDayState({ ...empty, fetching: true }).canSave).toBe(false)
        expect(journalDayState({ ...empty, failed: true })).toEqual({ failed: true, canSave: false })
    })

    it("does not remove a mood that is not known", () => {
        expect(journalDayState({ ...empty, mood: undefined }).canSave).toBe(false)
        expect(journalDayState({ ...empty, entry, mood: undefined, moodLoading: true }).canSave).toBe(false)
    })

    it("keeps an entry that is there editable when loading it again fails", () => {
        expect(journalDayState({ ...empty, entry, fetching: true, failed: true })).toEqual({ failed: false, canSave: true })
    })
})
