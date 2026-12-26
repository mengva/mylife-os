import { describe, expect, it } from "bun:test"
import { pickReceipts } from "./transactions.utils"

const file = (name: string) => new File(["x"], name, { type: "image/png" })
const LIMIT = "Up to 5"
const issueOf = (chosen: File) => (chosen.name.endsWith(".pdf") ? "Images only" : null)
const pick = (names: string[], room: number) => {
  const { files, issue } = pickReceipts(names.map(file), room, issueOf, LIMIT)
  return [files.map((chosen) => chosen.name), issue]
}

describe("pickReceipts", () => {
  it("takes every accepted image while there is room", () => {
    expect(pick(["a.png", "b.png"], 5)).toEqual([["a.png", "b.png"], null])
    expect(pick([], 5)).toEqual([[], null])
  })

  it("leaves out refused files, keeps the others and tells the first problem", () => {
    expect(pick(["a.pdf", "b.png"], 5)).toEqual([["b.png"], "Images only"])
  })

  it("takes only as many as still fit, and says so", () => {
    expect(pick(["a.png", "b.png", "c.png"], 2)).toEqual([["a.png", "b.png"], LIMIT])
    expect(pick(["a.png"], 0)).toEqual([[], LIMIT])
    // A refused file does not take a place.
    expect(pick(["a.pdf", "b.png"], 1)).toEqual([["b.png"], "Images only"])
  })
})
