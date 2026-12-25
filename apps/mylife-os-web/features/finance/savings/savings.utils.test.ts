import { describe, expect, it } from "bun:test"
import { overallProgress } from "./savings.utils"

describe("overallProgress", () => {
  it("is the saved part of the target, and 0 without goals or target", () => {
    expect(overallProgress({ saved: 20.5, target: 100 })).toBe(21)
    expect(overallProgress({ saved: 5, target: 0 })).toBe(0)
    expect(overallProgress(undefined)).toBe(0)
  })
})
