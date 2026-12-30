import type { Locator, Page } from "@playwright/test"
import { menuLink, openMenuGroup } from "./menu"
import { expect, resetRateLimits } from "./test"

const SAMPLES_PER_SECOND = 8_000

/** A quiet, real WAV file that a browser plays: 8 bits, one channel. */
export function wav(seconds: number): Buffer {
  const samples = seconds * SAMPLES_PER_SECOND
  const file = Buffer.alloc(44 + samples)
  file.write("RIFF", 0)
  file.writeUInt32LE(36 + samples, 4)
  file.write("WAVEfmt ", 8)
  file.writeUInt32LE(16, 16)
  file.writeUInt16LE(1, 20) // PCM
  file.writeUInt16LE(1, 22)
  file.writeUInt32LE(SAMPLES_PER_SECOND, 24)
  file.writeUInt32LE(SAMPLES_PER_SECOND, 28)
  file.writeUInt16LE(1, 32)
  file.writeUInt16LE(8, 34)
  file.write("data", 36)
  file.writeUInt32LE(samples, 40)
  for (let i = 0; i < samples; i++) file[44 + i] = 128 + Math.round(20 * Math.sin((2 * Math.PI * 440 * i) / SAMPLES_PER_SECOND))
  return file
}

export async function createSong(page: Page, title: string): Promise<void> {
  await page.goto("/music/songs")
  // An empty page offers the same button twice.
  await page.getByRole("main").getByRole("button", { name: "Write a song" }).first().click()
  const form = page.getByRole("dialog")
  await form.locator("#song-title").fill(title)
  await form.locator("#song-lyrics").fill(`The words of ${title}`)
  await form.getByRole("button", { name: "Save", exact: true }).click()
  await expect(form).toBeHidden()
  await expect(songCard(page, title)).toBeVisible()
}

/** Uploads a sound of this length to a song, through the page. */
export async function uploadAudio(page: Page, song: string, seconds: number): Promise<void> {
  await page.goto("/music/upload")
  await page.getByLabel("Song", { exact: true }).selectOption({ label: song })
  await page.locator('input[type="file"]').setInputFiles({ name: `${song}.wav`, mimeType: "audio/wav", buffer: wav(seconds) })
  await page.getByRole("button", { name: "Upload all" }).click()
  await expect(page.getByText("Uploaded", { exact: true })).toBeVisible()
}

export async function createSongWithAudio(page: Page, title: string, seconds: number): Promise<void> {
  // Several songs in a row are more requests a minute than a person makes.
  await resetRateLimits()
  await createSong(page, title)
  await uploadAudio(page, title, seconds)
}

export const songCard = (page: Page, title: string): Locator =>
  page.getByRole("main").getByRole("button").filter({ has: page.getByRole("heading", { name: title, exact: true }) })

/** Opens a song from "My songs" and returns the window with its lyrics. */
export async function openSong(page: Page, title: string): Promise<Locator> {
  await songCard(page, title).click()
  const dialog = page.getByRole("dialog", { name: title, exact: true })
  await expect(dialog).toContainText(`The words of ${title}`)
  return dialog
}

export const playerBar = (page: Page): Locator => page.getByRole("region", { name: "Music bar" })

const seconds = async (page: Page) => Number(await playerBar(page).getByRole("slider").inputValue())
/** The music plays now: its time moves on. */
export async function expectPlaying(page: Page): Promise<void> {
  const before = await seconds(page)
  await expect.poll(() => seconds(page), { message: "the music moves on" }).toBeGreaterThan(before)
}

export const listenedTo = async (page: Page, atLeast: number) =>
  expect.poll(() => seconds(page), { message: `${atLeast} seconds played`, timeout: (atLeast + 10) * 1_000 }).toBeGreaterThanOrEqual(atLeast)

export async function playInLibrary(page: Page, title: string): Promise<void> {
  await page.goto("/music/library")
  await page.getByRole("button", { name: `Play ${title}`, exact: true }).click()
  await expectPlaying(page)
}

/** Opens the listening history through the menu, so the player stays. */
export async function openHistory(page: Page): Promise<Locator> {
  await openMenuGroup(page, "Music & library")
  await menuLink(page, "Listening history").click()
  await expect(page.getByRole("heading", { name: "Listening history" }).last()).toBeVisible()
  return page.getByRole("main").getByRole("listitem")
}

/** A track in the open playlist. */
export const track = (page: Page, song: string) => page.getByRole("main").getByRole("listitem").filter({ hasText: `${song}.wav` })

/** Makes a playlist of these songs, in this order, and leaves its page open. */
export async function createPlaylist(page: Page, name: string, songs: string[]): Promise<void> {
  await page.goto("/music/playlists")
  await page.getByRole("button", { name: "New playlist" }).click()
  await page.getByLabel("Playlist name…").fill(name)
  await page.getByRole("button", { name: "Create" }).click()
  await expect(page.getByRole("heading", { name, exact: true, level: 2 })).toBeVisible()
  for (const song of songs) {
    await page.getByLabel("Add audio…").selectOption({ label: `${song} · ${song}.wav · 1:00` })
    await page.getByRole("button", { name: "Add", exact: true }).click()
    await expect(track(page, song)).toBeVisible()
  }
}
