// Plain values for playlist validation (no Zod, no translated text).

export const PLAYLIST_NAME_MAX_LENGTH = 80;
export const PLAYLIST_DESCRIPTION_MAX_LENGTH = 200;
/** Audio files one playlist can hold (checked by the server). */
export const PLAYLIST_MAX_AUDIOS = 500;

export const PLAYLIST_MOVE_DIRECTIONS = ["UP", "DOWN"] as const;
export type PlaylistMoveDirection = (typeof PLAYLIST_MOVE_DIRECTIONS)[number];
