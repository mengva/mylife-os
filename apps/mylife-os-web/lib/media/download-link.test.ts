import { describe, expect, it } from "bun:test"
import { isLinkExpired } from "./download-link"

const NOW = Date.parse("2026-12-29T10:00:00.000Z")
const link = (expires: number) => `/media/chat/a?expires=${expires}&signature=x`

describe("the link of a download", () => {
  it("is used while it works, and not in its last minute", () => {
    expect(isLinkExpired(link(NOW + 3_600_000), NOW)).toBe(false)
    expect(isLinkExpired(link(NOW + 30_000), NOW)).toBe(true)
    expect(isLinkExpired(link(NOW - 1), NOW)).toBe(true)
    expect(isLinkExpired("/media/chat/a", NOW)).toBe(true)
  })
})
