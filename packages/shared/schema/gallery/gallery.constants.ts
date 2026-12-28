// Plain values for the gallery (no Zod, no translated text).
// Types and sizes of the files are the ones of schema/media (photos and videos).

export const GALLERY_CAPTION_MAX_LENGTH = 500;

/** A date taken may be this far ahead of the server: the clock of a phone is not always right. */
export const GALLERY_CLOCK_MARGIN_MS = 5 * 60 * 1000;
