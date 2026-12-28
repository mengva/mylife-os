import { describe, expect, it } from "bun:test"
import type { PlaylistDetail } from "./playlists.types"
import { playlistQueue } from "./playlists.utils"

const track = (audioId: string): PlaylistDetail["tracks"][number] => ({
  audioId, kind: "MASTER", title: `Track ${audioId}`, fileName: `${audioId}.mp3`, durationSeconds: 60, streamUrl: `https://audio.test/${audioId}`,
  song: { id: `song-${audioId}`, title: `Song ${audioId}`, coverUrl: null },
})

describe("playlistQueue", () => {
  it("keeps the play order and what the player needs of each track", () => {
    const queue = playlistQueue({ id: "p1", tracks: [track("b"), track("a")] })
    expect(queue).toMatchObject({ source: "PLAYLIST", id: "p1" })
    expect(queue.tracks.map(({ id }) => id)).toEqual(["b", "a"])
    expect(queue.tracks[0]).toEqual({
      id: "b", kind: "MASTER", title: "Track b", durationSeconds: 60, streamUrl: "https://audio.test/b",
      song: { id: "song-b", title: "Song b" },
    })
  })
})
