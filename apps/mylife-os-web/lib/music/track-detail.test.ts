import { describe, expect, it } from "bun:test"
import { trackDetail } from "./track-detail"

describe("trackDetail", () => {
  const song = { title: "ດອກຈຳປາ" }

  it("shows the song below an audio with a title of its own", () => {
    expect(trackDetail({ title: "Live", fileName: "live.mp3", song })).toBe("ດອກຈຳປາ")
  })

  it("shows the file name instead of the same name twice", () => {
    expect(trackDetail({ title: "ດອກຈຳປາ", fileName: "live.mp3", song })).toBe("live.mp3")
  })
})
