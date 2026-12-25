// Plain values for backup validation (no Zod, no translated text).

/** Data sections a user can include in a backup export. */
export const BACKUP_SECTIONS = ["profile", "dailyLife", "personalGrowth", "finance", "music"] as const;
export type BackupSectionValue = (typeof BACKUP_SECTIONS)[number];

/**
 * Bump when the shape of the exported file changes.
 * 2: songs have `audios`, journal entries have `journalSongs`.
 */
export const BACKUP_FORMAT_VERSION = 2;
