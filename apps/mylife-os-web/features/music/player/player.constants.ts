// The player's texts are part of the library's translations (locales/<locale>/music/library.json).
export const NS = "music/library"

export const LIBRARY_HREF = "/music/library"

/** Also the CSS variable `--player-height` while the bar is on the screen. */
export const BAR_HEIGHT = "5rem"

/** Listens shorter than this are not saved to listening history. */
export const MIN_LISTEN_SECONDS = 3

/**
 * While a song plays its listen is saved after MIN_LISTEN_SECONDS and then this often, so closing
 * the tab loses only the last seconds.
 */
export const SAVE_EVERY_SECONDS = 10

/** Signing out waits at most this long for the last listen to be saved. */
export const STOP_TIMEOUT_MS = 2_000
