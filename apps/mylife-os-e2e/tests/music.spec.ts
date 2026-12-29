import type { Page } from "@playwright/test"
import { expectDownload, storedFiles, watchUploads } from "./helpers/download"
import { menuLink, openMenuGroup } from "./helpers/menu"
import {
  createSong,
  createSongWithAudio,
  expectPlaying,
  listenedTo,
  openHistory,
  openSong,
  playerBar,
  playInLibrary,
  songCard,
  wav,
} from "./helpers/music"
import { expect, test } from "./helpers/test"
import { newUser, register, signOut } from "./helpers/users"

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
})

test("audio files uploaded without a song become songs of their own, which can be renamed without lyrics", async ({ page }) => {
  const file = (name: string) => ({ name, mimeType: "audio/wav", buffer: wav(5) })
  await page.goto("/music/upload")
  await expect(page.getByLabel("Song", { exact: true })).toHaveValue("")
  await page.locator('input[type="file"]').setInputFiles([file("DJ part 5.wav"), file("Rain.wav")])
  await page.getByRole("button", { name: "Upload all" }).click()
  await expect(page.getByText("Uploaded", { exact: true })).toHaveCount(2)

  await page.goto("/music/songs")
  await expect(songCard(page, "Rain")).toBeVisible()
  await songCard(page, "DJ part 5").click()
  await expect(page.getByRole("dialog")).toContainText("No lyrics yet.")
  await page.getByRole("dialog").getByRole("button", { name: "Edit" }).click()
  await page.locator("#song-title").fill("The Battle of Destiny")
  await page.getByRole("dialog").getByRole("button", { name: "Save", exact: true }).click()
  await expect(songCard(page, "The Battle of Destiny")).toBeVisible()

  await page.goto("/music/library")
  // The library calls it by its new name too, with the name of the file below.
  await expect(page.getByRole("row").filter({ hasText: "The Battle of Destiny" })).toContainText("DJ part 5.wav")
  await page.getByRole("button", { name: "Play The Battle of Destiny", exact: true }).click()
  await expectPlaying(page)
  await expect(playerBar(page)).toContainText("The Battle of Destiny")
})

test("a song is downloaded from the library and from its lyrics, and leaves the cloud when it is deleted forever", async ({ page }) => {
  const uploads = watchUploads(page)
  await createSongWithAudio(page, "ດອກຈຳປາ", 2)
  const file = { name: "ດອກຈຳປາ.wav", buffer: wav(2) }

  // The first answer has links that no longer work: a click brings new ones.
  let isFirst = true
  await page.route(/music\.library\.list/, async (route) => {
    if (!isFirst) return route.fallback()
    isFirst = false
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()).replace(/expires=\d+/g, "expires=1000") })
  })
  await page.goto("/music/library")
  await expectDownload(page, page.getByRole("button", { name: "Download ດອກຈຳປາ", exact: true }), file)
  await expectDownload(page, page.getByRole("button", { name: "Download ດອກຈຳປາ", exact: true }), file)

  await createSong(page, "Only words")
  let dialog = await openSong(page, "Only words")
  await expect(dialog.getByRole("button", { name: "Download audio" })).toBeDisabled()
  await page.keyboard.press("Escape")
  dialog = await openSong(page, "ດອກຈຳປາ")
  await expectDownload(page, dialog.getByRole("button", { name: "Download audio" }), file)

  await dialog.getByRole("button", { name: "Delete" }).click()
  await page.getByRole("dialog", { name: "Delete this song?" }).getByRole("button", { name: "Delete" }).click()
  await expect(songCard(page, "ດອກຈຳປາ")).toHaveCount(0)
  expect(await storedFiles(uploads)).toEqual([200])
  await page.goto("/settings/trash")
  await page.getByRole("main").getByRole("listitem").getByRole("button", { name: "Delete forever" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Delete forever" }).click()
  await expect.poll(() => storedFiles(uploads)).toEqual([404])
})

test("music goes on while the language changes, and what was typed stays", async ({ page }) => {
  await createSongWithAudio(page, "Long song", 60)
  await playInLibrary(page, "Long song")
  await page.getByRole("main").getByRole("textbox").fill("Long")
  // Found by its place, not its name: that is in another language each time.
  const time = page.locator("section", { hasText: "Long song" }).last().getByRole("slider")

  for (const [language, title] of [["lo", "ຄັງເພງ"], ["th", "คลังเพลง"], ["zh", "音乐库"], ["en", "Music library"]] as const) {
    const before = Number(await time.inputValue())
    await page.locator("header button").filter({ has: page.locator("[lang]") }).click()
    await page.getByRole("menuitem").filter({ has: page.locator(`[lang="${language}"]`) }).click()
    await expect(page.locator("html")).toHaveAttribute("lang", language)
    await expect(page.getByRole("main").getByRole("heading", { name: title, exact: true })).toBeVisible()
    // A player that was started anew would be gone, or back at 0.
    await expect.poll(async () => Number(await time.inputValue()), { message: `the music moves on in "${language}"` }).toBeGreaterThan(before + 1)
    await expect(page.getByRole("main").getByRole("textbox")).toHaveValue("Long")
  }
})

test("music goes on while the pages change, and the bar controls it", async ({ page }) => {
  await createSongWithAudio(page, "Long song", 60)
  await createSongWithAudio(page, "Other song", 60)
  await expect(playerBar(page)).toBeHidden()
  await playInLibrary(page, "Long song")

  await menuLink(page, "Dashboard").click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(playerBar(page)).toContainText("Long song")
  await expectPlaying(page)

  await openMenuGroup(page, "Finance")
  await menuLink(page, "Accounts").click()
  await expect(page).toHaveURL(/\/finance\/accounts$/)
  await expectPlaying(page)

  await playerBar(page).getByRole("button", { name: "Pause" }).click()
  await expect(playerBar(page).getByRole("button", { name: "Play", exact: true })).toBeVisible()
  await playerBar(page).getByRole("button", { name: "Next track" }).click()
  await expect(playerBar(page)).toContainText("Other song")
  await expectPlaying(page)

  await playerBar(page).getByRole("button", { name: "Close player" }).click()
  await expect(playerBar(page)).toBeHidden()
})

test("one song is repeated until that is turned off", async ({ page }) => {
  await createSongWithAudio(page, "Other song", 60)
  await createSongWithAudio(page, "Short song", 5)
  await playInLibrary(page, "Short song")
  const inCard = page.getByRole("main").getByRole("button", { name: "Repeat this song" })
  const inBar = playerBar(page).getByRole("button", { name: "Repeat this song" })
  await inCard.click()
  await expect(inCard).toHaveAttribute("aria-pressed", "true")
  await expect(inBar).toHaveAttribute("aria-pressed", "true")

  // Without repeating, "Other song" would come after it.
  const finished = (await openHistory(page)).filter({ hasText: "Listened to the end (0:05)" })
  await expect(finished).toHaveCount(2)
  await expect(playerBar(page)).toContainText("Short song")

  await inBar.click()
  await expect(inBar).toHaveAttribute("aria-pressed", "false")
  await expect(playerBar(page)).toContainText("Other song")
})

test("a song gets another name, a style and lyrics from the library while it plays", async ({ page }) => {
  await createSongWithAudio(page, "Long song", 60)
  await playInLibrary(page, "Long song")
  await page.getByRole("button", { name: "Edit song", exact: true }).click()
  const form = page.getByRole("dialog", { name: "Edit song" })
  await expect(form.locator("#song-title")).toHaveValue("Long song")
  await form.locator("#song-title").fill("Champa flower")
  await form.getByLabel("Style 1", { exact: true }).fill("Slow ballad")
  await form.locator("#song-lyrics").fill("The words of Champa flower")
  await form.getByRole("button", { name: "Save", exact: true }).click()
  await expect(form).toBeHidden()

  // Everywhere at once, and the music goes on.
  await expect(page.getByRole("main").getByRole("heading", { name: "Champa flower" })).toBeVisible()
  await expect(playerBar(page)).toContainText("Champa flower")
  await expect(playerBar(page)).toContainText("Slow ballad")
  await expect(page.getByRole("button", { name: "Pause Champa flower", exact: true })).toBeVisible()
  await expectPlaying(page)

  // The same editor opens from the row of a song.
  await page.getByRole("button", { name: "Edit Champa flower", exact: true }).click()
  await expect(form.locator("#song-lyrics")).toHaveValue("The words of Champa flower")
})

test("songs are sorted into folders, and a folder plays only its own songs", async ({ page }) => {
  // Uploaded together without a song, each file becomes a song of its own.
  await page.goto("/music/upload")
  const files = ["One", "Two", "Three"].map((song) => ({ name: `${song}.wav`, mimeType: "audio/wav", buffer: wav(60) }))
  await page.locator('input[type="file"]').setInputFiles(files)
  await page.getByRole("button", { name: "Upload all" }).click()
  await expect(page.getByText("Uploaded", { exact: true })).toHaveCount(3)
  await page.goto("/music/library")
  const form = page.getByRole("dialog", { name: "Edit song" })
  const save = async () => {
    await form.getByRole("button", { name: "Save", exact: true }).click()
    await expect(form).toBeHidden()
  }

  // A new folder can be made while a song is edited.
  await page.getByRole("button", { name: "Edit One", exact: true }).click()
  await form.getByRole("button", { name: "New folder" }).click()
  await form.getByLabel("Folder name").fill("Pop")
  await form.getByLabel("Folder name").press("Enter")
  await expect(form.getByLabel("Folder", { exact: true }).locator("option:checked")).toHaveText("Pop")
  await save()
  await page.getByRole("button", { name: "Edit Three", exact: true }).click()
  await form.getByLabel("Folder", { exact: true }).selectOption({ label: "Pop" })
  await save()

  await page.getByRole("button", { name: "Pop", exact: true }).click()
  const plays = page.getByRole("main").getByRole("table").getByRole("button", { name: /^(Play|Pause) / })
  await expect(plays).toHaveCount(2)
  await page.getByRole("button", { name: "Play Three", exact: true }).click()
  await expectPlaying(page)
  // Without the folder there are three songs to go through, so two steps would not lead back to Three.
  await playerBar(page).getByRole("button", { name: "Next track" }).click()
  await expect(playerBar(page)).toContainText("One")
  await playerBar(page).getByRole("button", { name: "Next track" }).click()
  await expect(playerBar(page)).toContainText("Three")

  await page.getByRole("button", { name: "All folders" }).click()
  await expect(plays).toHaveCount(3)
})

test("a folder is renamed, its name is used once, and deleting it keeps its songs", async ({ page }) => {
  await createSong(page, "Loose song")
  await page.getByRole("button", { name: "New folder" }).click()
  const folders = page.getByRole("dialog", { name: "Folders" })
  for (const name of ["Pop", "Ballad"]) {
    await folders.getByRole("button", { name: "New folder" }).click()
    await folders.getByLabel("Folder name").fill(name)
    await folders.getByRole("button", { name: "Create" }).click()
    await expect(folders.getByRole("listitem").filter({ hasText: name })).toContainText("0 songs")
  }
  await folders.getByRole("button", { name: "Rename Ballad" }).click()
  await folders.getByLabel("Folder name").fill("pop")
  await folders.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("A folder with this name already exists.")).toBeVisible()
  await folders.getByLabel("Folder name").fill("Luk thung")
  await folders.getByRole("button", { name: "Save" }).click()
  await expect(folders.getByRole("listitem")).toHaveText([/Luk thung/, /Pop/])
  await page.keyboard.press("Escape")

  // A song written while a folder is shown starts in it.
  await page.getByRole("button", { name: "Luk thung 0" }).click()
  await expect(page.getByRole("main")).toContainText("No songs in this folder yet.")
  await page.getByRole("button", { name: "Write a song" }).first().click()
  const form = page.getByRole("dialog", { name: "Write a song" })
  await form.locator("#song-title").fill("Country song")
  await form.locator("#song-lyrics").fill("The words of Country song")
  await form.getByRole("button", { name: "Save", exact: true }).click()
  await expect(songCard(page, "Country song")).toContainText("Luk thung")
  await expect(songCard(page, "Loose song")).toBeHidden()

  await page.getByRole("button", { name: "Manage folders" }).click()
  await folders.getByRole("button", { name: "Delete Luk thung" }).click()
  await page.getByRole("dialog", { name: "Delete this folder?" }).getByRole("button", { name: "Delete", exact: true }).click()
  await expect(folders.getByRole("listitem")).toHaveText([/Pop/])
  await page.keyboard.press("Escape")
  await expect(songCard(page, "Loose song")).toBeVisible()
  await expect(songCard(page, "Country song")).toBeVisible()
  await expect(songCard(page, "Country song")).not.toContainText("Luk thung")
})

test("the history says how far a song was listened to, and which one was finished", async ({ page }) => {
  await createSongWithAudio(page, "Short song", 5)
  await playInLibrary(page, "Short song")
  // It is the only song, so it starts again when it is finished.
  const listens = await openHistory(page)
  const finished = listens.filter({ hasText: "Listened to the end (0:05)" }).first()
  await expect(finished).toContainText("5 sec listened")
  await playerBar(page).getByRole("button", { name: "Close player" }).click()

  await createSongWithAudio(page, "Long song", 60)
  await playInLibrary(page, "Long song")
  await listenedTo(page, 4)
  await openHistory(page)
  const paused = listens.filter({ hasText: "Long song" })
  await expect(paused.getByText("Playing", { exact: true })).toBeVisible()
  await playerBar(page).getByRole("button", { name: "Pause" }).click()
  await expect(paused).toContainText(/Reached 0:\d\d of 1:00 · \d+ sec listened/)
  await expect(paused).toContainText("Paused")

  // Going on and closing the player is still the same listen.
  await playerBar(page).getByRole("button", { name: "Play", exact: true }).click()
  await expectPlaying(page)
  await playerBar(page).getByRole("button", { name: "Close player" }).click()
  await expect(paused.getByText("Stopped", { exact: true })).toBeVisible()
  await expect(paused).toHaveCount(1)
})

test("a listen is kept when the tab is closed in the middle of a song", async ({ page }) => {
  await createSongWithAudio(page, "Long song", 60)
  await playInLibrary(page, "Long song")
  await listenedTo(page, 6)
  // Loading the page again ends the player at once, as closing the tab does.
  await page.goto("/music/history")
  await expect(playerBar(page)).toBeHidden()
  await expect(page.getByRole("main").getByRole("listitem")).toContainText(/Reached 0:0\d of 1:00 · \d sec listened/)
})

test("signing out stops the music, and the next person does not see it", async ({ page }) => {
  await createSongWithAudio(page, "Private song", 60)
  await playInLibrary(page, "Private song")
  await signOut(page)
  await expect(playerBar(page)).toBeHidden()
  await register(page, newUser("Anna"))
  await expect(page.getByRole("heading", { name: "Dashboard" }).first()).toBeVisible()
  await expect(playerBar(page)).toBeHidden()
})

test("a song gets a heart in its lyrics, and the favorites can be shown alone", async ({ page }) => {
  await createSong(page, "First song")
  await createSong(page, "Second song")
  const titles = page.getByRole("main").getByRole("heading", { level: 3 })
  await expect(titles).toHaveText(["Second song", "First song"])

  const heart = (await openSong(page, "First song")).getByRole("button", { name: "Favorite: First song" })
  await expect(heart).toHaveAttribute("aria-pressed", "false")
  await heart.click()
  await expect(heart).toContainText("Liked")
  await expect(heart).toHaveAttribute("aria-pressed", "true")
  await page.keyboard.press("Escape")

  await page.reload()
  await expect(songCard(page, "First song")).toContainText("Favorite")
  // A heart does not count as a change of the song: the order is the same.
  await expect(titles).toHaveText(["Second song", "First song"])

  await page.getByRole("button", { name: "Favorites" }).click()
  await expect(titles).toHaveText(["First song"])
  await (await openSong(page, "First song")).getByRole("button", { name: "Favorite: First song" }).click()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("main")).toContainText("No favorites yet.")
})

test("the heart in the bar and the one in the lyrics are the same", async ({ page }) => {
  await createSongWithAudio(page, "Long song", 60)
  await playInLibrary(page, "Long song")
  await playerBar(page).getByRole("button", { name: "Favorite: Long song" }).click()
  await openMenuGroup(page, "Music & library")
  await menuLink(page, "My songs").click()
  await expect(songCard(page, "Long song")).toContainText("Favorite")
  await (await openSong(page, "Long song")).getByRole("button", { name: "Favorite: Long song" }).click()
  await page.keyboard.press("Escape")
  await expect(playerBar(page).getByRole("button", { name: "Favorite: Long song" })).toHaveAttribute("aria-pressed", "false")
})

test("a song is saved to a playlist from its lyrics, once", async ({ page }) => {
  await createSong(page, "Only words")
  const words = await openSong(page, "Only words")
  await expect(words.getByRole("button", { name: "Save to playlist" })).toBeDisabled()
  await expect(words).toContainText("This song has no audio yet.")

  await createSongWithAudio(page, "Long song", 60)
  await page.goto("/music/songs")
  const song = await openSong(page, "Long song")
  await song.getByRole("button", { name: "Save to playlist" }).click()
  const save = page.getByRole("dialog", { name: "Save to playlist" })
  await save.getByRole("button", { name: "New playlist" }).click()
  await save.getByLabel("Playlist name…").fill("Evening")
  await save.getByRole("button", { name: "Create" }).click()
  await expect(save).toBeHidden()

  await song.getByRole("button", { name: "Save to playlist" }).click()
  await save.getByRole("button", { name: /^Evening/ }).click()
  await expect(page.getByText("Already in this playlist.")).toBeVisible()
  await expect(save).toBeVisible()

  await page.goto("/music/playlists")
  await expect(page.getByRole("main").getByRole("listitem").filter({ hasText: "Long song.wav" })).toHaveCount(1)
})

/** Makes a playlist of these songs, in this order, and leaves its page open. */
async function createPlaylist(page: Page, name: string, songs: string[]): Promise<void> {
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
const track = (page: Page, song: string) => page.getByRole("main").getByRole("listitem").filter({ hasText: `${song}.wav` })

test("a playlist plays in its order on every page, also after a look at the library", async ({ page }) => {
  for (const song of ["One", "Two", "Three"]) await createSongWithAudio(page, song, 60)
  await createPlaylist(page, "Evening", ["Two", "One", "Three"])
  const main = page.getByRole("main")

  await main.getByRole("button", { name: "Play", exact: true }).click()
  await expect(playerBar(page)).toContainText("Two")
  await expectPlaying(page)
  await expect(track(page, "Two")).toHaveAttribute("aria-current", "true")
  await listenedTo(page, 4)

  // The library lists the newest first: Three would be before Two there.
  await menuLink(page, "Music library").click()
  await expect(main.getByRole("button", { name: "Pause Two", exact: true })).toBeVisible()
  await playerBar(page).getByRole("button", { name: "Next track" }).click()
  await expect(playerBar(page)).toContainText("One")

  const listens = await openHistory(page)
  await expect(listens.filter({ hasText: "Two" })).toContainText("Playlist")
})

test("a playlist can start at any track, and follows its order when that changes", async ({ page }) => {
  for (const song of ["One", "Two", "Three"]) await createSongWithAudio(page, song, 60)
  await createPlaylist(page, "Evening", ["One", "Two", "Three"])

  await page.getByRole("button", { name: "Play Two", exact: true }).click()
  await expect(playerBar(page)).toContainText("Two")
  await expectPlaying(page)
  // The button above the tracks is for the same playlist.
  await page.getByRole("main").getByRole("button", { name: "Pause", exact: true }).click()
  await expect(page.getByRole("button", { name: "Play Two", exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Play Two", exact: true }).click()
  await expectPlaying(page)

  await track(page, "Three").getByRole("button", { name: "Remove from playlist" }).click()
  await expect(track(page, "Three")).toHaveCount(0)
  await track(page, "Two").getByRole("button", { name: "Move up" }).click()
  await expect(page.getByRole("main").getByRole("listitem").filter({ hasText: ".wav" }).first()).toContainText("Two")
  // The message about the change is above the bar, not on its buttons.
  const barTop = (await playerBar(page).boundingBox())!.y
  // It slides in from below, so this is about where it comes to rest.
  await expect
    .poll(async () => {
      const message = await page.getByText("Order saved.").boundingBox()
      return message ? message.y + message.height : Infinity
    })
    .toBeLessThanOrEqual(barTop)
  await playerBar(page).getByRole("button", { name: "Next track" }).click()
  await expect(playerBar(page)).toContainText("One")
  await playerBar(page).getByRole("button", { name: "Next track" }).click()
  await expect(playerBar(page)).toContainText("Two")
})

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test("the bar fits the screen and covers nothing of the page", async ({ page }) => {
    await createSongWithAudio(page, "A song with quite a long name", 60)
    await playInLibrary(page, "A song with quite a long name")
    const bar = playerBar(page)
    for (const name of ["Pause", "Next track", "Close player"]) await expect(bar.getByRole("button", { name })).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.getElementById("web")!.scrollWidth)).toBe(375)

    await page.locator("#web").evaluate((element) => element.scrollTo(0, element.scrollHeight))
    const main = (await page.getByRole("main").boundingBox())!
    const box = (await bar.boundingBox())!
    expect(main.y + main.height).toBeLessThanOrEqual(box.y + 1)
    expect(Math.round(box.y + box.height)).toBe(812)
  })
})
