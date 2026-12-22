// Translation namespaces (file paths under locales/<locale>/)
export const NS = "music/upload"
export const COMMON_NS = "music/common"

export const MAX_UPLOAD_MB = 50
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
export const ACCEPTED_AUDIO_EXTENSIONS = /\.(mp3|wav|m4a|flac|ogg)$/i
export const UPLOAD_TITLE_MAX_LENGTH = 120

/** Demo upload speed: one progress tick every N ms. */
export const DEMO_TICK_MS = 350
export const RECENT_UPLOADS_SHOWN = 6
