import { afterEach, beforeEach, describe, expect, it } from "bun:test"
import { DEFAULT_DATE_SETTINGS, setDateSettings } from "@/lib/dates/date-settings"
import type { GalleryItem } from "./items.types"
import { changesOf, detailsOf, downloadUrlOf, groupByMonth, itemName, takenAtOf } from "./items.utils"

beforeEach(() => setDateSettings({ ...DEFAULT_DATE_SETTINGS, timeZone: "Asia/Vientiane" }))
afterEach(() => setDateSettings(DEFAULT_DATE_SETTINGS))

const item = (id: string, takenAt: string, caption: string | null = null): GalleryItem => ({
  id, takenAt, caption, isFavorite: false, assetId: id, kind: "IMAGE", url: "/x", thumbnailUrl: null,
  fileName: `${id}.jpg`, sizeBytes: 1, width: null, height: null, durationSeconds: null,
})

describe("gallery months", () => {
  it("follow the user's calendar, not UTC, and keep the order", () => {
    const items = [
      item("c", "2026-12-05T03:00:00.000Z"),
      item("b", "2026-11-30T18:00:00.000Z"), // 1 December, 01:00 in Laos
      item("a", "2026-11-30T10:00:00.000Z"),
    ]
    expect(groupByMonth(items).map(({ day, items: list }) => [day, list.map(({ id }) => id)])).toEqual([
      ["2026-12-01", ["c", "b"]],
      ["2026-11-01", ["a"]],
    ])
    expect(groupByMonth([])).toEqual([])
  })
})

describe("when a file was taken", () => {
  it("is what the device knows, and never in the future", () => {
    const now = Date.parse("2026-12-28T10:00:00.000Z")
    const file = (lastModified: number) => new File(["x"], "a.jpg", { lastModified })
    expect(takenAtOf(file(Date.parse("2026-12-01T08:00:00.000Z")), now)).toBe("2026-12-01T08:00:00.000Z")
    expect(takenAtOf(file(now + 60_000), now)).toBe("2026-12-28T10:00:00.000Z")
    expect(takenAtOf(file(0), now)).toBe("2026-12-28T10:00:00.000Z")
  })
})

describe("details of an item", () => {
  const photo = item("a", "2026-12-01T08:00:42.000Z", "Vang Vieng")

  it("is named by its caption, or by its file", () => {
    expect(itemName(photo)).toBe("Vang Vieng")
    expect(itemName(item("a", photo.takenAt))).toBe("a.jpg")
  })

  it("is downloaded with a link that asks for the original file", () => {
    expect(downloadUrlOf("/media/chat/a?expires=1&signature=x")).toBe("/media/chat/a?expires=1&signature=x&download=1")
  })

  it("sends only what was changed", () => {
    const details = detailsOf(photo)
    expect(details).toEqual({ caption: "Vang Vieng", day: "2026-12-01", time: "15:00" })
    expect(changesOf(photo, details)).toEqual({})
    expect(changesOf(photo, { ...details, caption: "  " })).toEqual({ caption: "" })
    expect(changesOf(photo, { ...details, day: "2026-11-30", time: "" })).toEqual({ takenAt: "2026-11-29T17:00:00.000Z" })
    // Without a day there is no date: the shared schema refuses it.
    expect(changesOf(photo, { ...details, day: "" })).toEqual({ takenAt: "" })
  })
})
