// Plain values for songwriting validation (no Zod, no translated text).
// A song is stored in Prisma `Song` (title, styles) and `SongVersion` (lyrics).

export const SONG_TITLE_MAX_LENGTH = 150;
/** One style, e.g. "Slow pop ballad, female vocal, 70 BPM". */
export const SONG_STYLE_MAX_LENGTH = 500;
/** Styles per song. */
export const SONG_STYLES_MAX = 10;
export const SONG_LYRICS_MAX_LENGTH = 10_000;
export const SONG_SEARCH_MAX_LENGTH = 100;

export const SONGS_DEFAULT_PAGE_SIZE = 20;
export const SONGS_MAX_PAGE_SIZE = 100;

/**
 * Songs per import request. With the longest lyrics a request still fits the
 * server's 1 MB tRPC body limit only in small batches, so the client also splits
 * an import by size (see SONG_IMPORT_MAX_BYTES).
 */
export const SONG_IMPORT_MAX_SONGS = 50;

/** Largest import request body the client sends, in bytes (below the 1 MB server limit). */
export const SONG_IMPORT_MAX_BYTES = 700 * 1024;
