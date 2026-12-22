// Plain values for music library validation (no Zod, no translated text).
// Enum values mirror the Prisma enums in apps/mylife-os-server/prisma/schema.prisma.

export const AUDIO_KINDS = ["DEMO", "RECORDING", "MASTER", "INSTRUMENTAL"] as const;
export type AudioKind = (typeof AUDIO_KINDS)[number];

/** Where a listen started. Stored in ListeningHistory.source. */
export const LISTENING_SOURCES = ["LIBRARY", "PLAYLIST", "JOURNAL"] as const;
export type ListeningSource = (typeof LISTENING_SOURCES)[number];

/** Final states a client may report when a listen ends (PLAYING is never sent). */
export const LISTEN_END_STATUSES = ["COMPLETED", "SKIPPED", "STOPPED", "PAUSED"] as const;
export type ListenEndStatus = (typeof LISTEN_END_STATUSES)[number];

export const LIBRARY_SORTS = ["newest", "title", "longest"] as const;
export type LibrarySort = (typeof LIBRARY_SORTS)[number];

export const LIBRARY_SEARCH_MAX_LENGTH = 100;
export const LIBRARY_DEFAULT_PAGE_SIZE = 50;
export const LIBRARY_MAX_PAGE_SIZE = 100;
export const LISTENING_HISTORY_DEFAULT_PAGE_SIZE = 20;

/** Upper bound for positions and listening time, in seconds (6 hours). */
export const LISTEN_MAX_SECONDS = 6 * 60 * 60;
