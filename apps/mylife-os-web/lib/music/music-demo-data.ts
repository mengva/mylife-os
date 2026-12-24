import type { AudioKind } from "@workspace/shared/schema/music"

/**
 * DEMO DATA ONLY.
 * Used by the music pages that have no backend yet (Playlists, Song Versions,
 * Upload Audio). Nothing here is saved; replace it with tRPC queries when the
 * matching server features exist.
 */

export interface DemoSong {
  id: string
  title: string
  genre: string
  bpm: number
  musicKey: string
}

export interface DemoAudio {
  id: string
  songId: string
  kind: AudioKind
  title: string
  durationSeconds: number
  sizeBytes: number
  isPrimary: boolean
}

export interface DemoSongVersion {
  versionNumber: number
  lyrics: string
  note: string
  /** YYYY-MM-DD */
  createdAt: string
}

const MB = 1024 * 1024

export const DEMO_SONGS: DemoSong[] = [
  { id: "song-1", title: "Mekong Sunset", genre: "Mor Lam", bpm: 112, musicKey: "Am" },
  { id: "song-2", title: "ຄືນນີ້ເຕັ້ນນຳກັນ", genre: "Dance", bpm: 128, musicKey: "F#m" },
  { id: "song-3", title: "Rainy Day in Vientiane", genre: "Lo-fi Pop", bpm: 84, musicKey: "C" },
  { id: "song-4", title: "ຄິດຮອດບ້ານ", genre: "Mor Lam Sing", bpm: 96, musicKey: "Dm" },
  { id: "song-5", title: "Night Shift Groove", genre: "House", bpm: 122, musicKey: "Gm" },
  { id: "song-6", title: "ສາວບ້ານນາ", genre: "Mor Lam", bpm: 118, musicKey: "Em" },
  { id: "song-7", title: "Deadline Energy", genre: "EDM", bpm: 130, musicKey: "Bm" },
  { id: "song-8", title: "Sabaidee Festival", genre: "Dance Pop", bpm: 124, musicKey: "A" },
]

export const DEMO_AUDIOS: DemoAudio[] = [
  { id: "audio-1", songId: "song-1", kind: "MASTER", title: "Mekong Sunset – Master", durationSeconds: 214, sizeBytes: 8.4 * MB, isPrimary: true },
  { id: "audio-2", songId: "song-1", kind: "DEMO", title: "Mekong Sunset – Demo v2", durationSeconds: 198, sizeBytes: 4.1 * MB, isPrimary: false },
  { id: "audio-3", songId: "song-1", kind: "INSTRUMENTAL", title: "Mekong Sunset – Instrumental", durationSeconds: 214, sizeBytes: 7.9 * MB, isPrimary: false },
  { id: "audio-4", songId: "song-2", kind: "RECORDING", title: "Dance Tonight – Take 3", durationSeconds: 187, sizeBytes: 6.2 * MB, isPrimary: true },
  { id: "audio-5", songId: "song-2", kind: "DEMO", title: "Dance Tonight – Demo", durationSeconds: 160, sizeBytes: 3.4 * MB, isPrimary: false },
  { id: "audio-6", songId: "song-3", kind: "DEMO", title: "Rainy Day – Idea sketch", durationSeconds: 92, sizeBytes: 1.9 * MB, isPrimary: true },
  { id: "audio-7", songId: "song-4", kind: "DEMO", title: "Missing Home – Demo", durationSeconds: 176, sizeBytes: 3.8 * MB, isPrimary: true },
  { id: "audio-8", songId: "song-6", kind: "MASTER", title: "Village Girl – Master", durationSeconds: 231, sizeBytes: 9.0 * MB, isPrimary: true },
  { id: "audio-9", songId: "song-6", kind: "RECORDING", title: "Village Girl – Live take", durationSeconds: 240, sizeBytes: 9.6 * MB, isPrimary: false },
  { id: "audio-10", songId: "song-6", kind: "INSTRUMENTAL", title: "Village Girl – Karaoke", durationSeconds: 231, sizeBytes: 8.7 * MB, isPrimary: false },
  { id: "audio-11", songId: "song-8", kind: "RECORDING", title: "Sabaidee – Take 1", durationSeconds: 205, sizeBytes: 6.8 * MB, isPrimary: true },
  { id: "audio-12", songId: "song-8", kind: "DEMO", title: "Sabaidee – Hook idea", durationSeconds: 45, sizeBytes: 0.9 * MB, isPrimary: false },
]

export const DEMO_PLAYLISTS: { id: string; name: string; description: string; audioIds: string[] }[] = [
  { id: "playlist-1", name: "Morning Run", description: "Steady tempo for 5 km runs", audioIds: ["audio-1", "audio-8", "audio-4", "audio-11"] },
  { id: "playlist-2", name: "Late Night Dance", description: "Peak-hour dance tracks", audioIds: ["audio-4", "audio-11", "audio-5"] },
  { id: "playlist-3", name: "Mor Lam Classics", description: "Traditional feel, new voice", audioIds: ["audio-8", "audio-1", "audio-10", "audio-7"] },
]

const BASE_LYRICS: Record<string, string[]> = {
  "song-1": ["Golden light on the river tonight", "Boats drift home as the day lets go", "Sticky rice and a song in my hand", "Sing it loud for the ones I know"],
  "song-2": ["Lights go down and the bass comes in", "Hands up high, let the night begin", "Move with me till the morning light", "Everybody dancing tonight", "One more round, don't stop the sound", "We came to feel alive"],
  "song-3": ["Rain on the roof of the old café", "Watching the street turn to grey", "Coffee cooling, thoughts drift away", "Maybe the sun will find its way"],
  "song-4": ["Far from home, I count the days", "Rice fields glowing in my mind", "Mother's voice in the evening haze", "Carry me back to the place I left behind", "Every road leads to the river", "Where my heart still stays"],
}

const VERSION_COUNT: Record<string, number> = {
  "song-1": 4, "song-2": 3, "song-3": 2, "song-4": 5, "song-5": 1, "song-6": 6, "song-7": 1, "song-8": 2,
}

const VERSION_NOTES = ["First sketch", "Added hook", "Reworked opening", "Tightened chorus", "Final polish", "Release cut"]

/** Builds a believable version history for a demo song (each version grows or reworks the lyrics). */
export function buildDemoVersions(songId: string): DemoSongVersion[] {
  const base = BASE_LYRICS[songId] ?? ["First idea for this song", "A line I want to keep"]
  const count = VERSION_COUNT[songId] ?? 1
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1
    const lines = base.slice(0, Math.min(base.length, n + 1))
    if (n >= 3) {
      const at = (n - 1) % lines.length
      lines[at] = `${base[at]} — reworked`
    }
    return {
      versionNumber: n,
      lyrics: lines.join("\n"),
      note: VERSION_NOTES[i] ?? "Update",
      createdAt: `2026-${n > 2 ? "11" : "10"}-${String(Math.min(28, 3 + n * 5)).padStart(2, "0")}`,
    }
  })
}

export const demoSong = (id: string) => DEMO_SONGS.find((s) => s.id === id)
export const demoAudio = (id: string) => DEMO_AUDIOS.find((a) => a.id === id)
