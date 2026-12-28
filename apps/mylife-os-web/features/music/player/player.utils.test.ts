import { describe, expect, it } from "bun:test"
import type { PlayerTrack } from "./player.types"
import { trackSubtitle, withSongOfNow } from "./player.utils"

const track = (title: string): PlayerTrack => ({
  id: "a", title, kind: "DEMO", durationSeconds: 60, streamUrl: "https://x/a.mp3", song: { id: "s", title: "Old name", genre: null },
})

describe("withSongOfNow", () => {
  it("shows a new name and new styles while the track plays", () => {
    expect(withSongOfNow(track("Old name"), { title: "New name", styles: ["Pop", "Khaen"] })).toEqual({
      ...track("New name"), song: { id: "s", title: "New name", genre: "Pop, Khaen" },
    })
  })

  it("keeps the title an audio file has of its own", () => {
    expect(withSongOfNow(track("Live"), { title: "New name", styles: [] })).toMatchObject({
      title: "Live", song: { title: "New name", genre: null },
    })
  })

  it("changes nothing until the song is loaded", () => {
    const before = track("Old name")
    expect(withSongOfNow(before, undefined)).toBe(before)
  })
})

describe("trackSubtitle", () => {
  it("says the name of the song only when the title is another one", () => {
    expect(trackSubtitle(track("Old name"))).toBe("")
    expect(trackSubtitle(track("Live"))).toBe("Old name")
    expect(trackSubtitle({ ...track("Live"), song: { id: "s", title: "Song", genre: "Pop" } })).toBe("Song · Pop")
  })
})
