/** Translation namespace of this feature (locales/<lang>/gallery/items.json). */
export const NS = "gallery/items"

/** What each filter asks the API for. */
export const GALLERY_FILTERS = {
  all: {},
  photos: { kind: "IMAGE" },
  videos: { kind: "VIDEO" },
  favorites: { favoritesOnly: true },
} as const

export type GalleryFilter = keyof typeof GALLERY_FILTERS

export const GALLERY_FILTER_KEYS = Object.keys(GALLERY_FILTERS) as GalleryFilter[]

/** Files chosen at one time: the API signs 30 unfinished uploads an hour. */
export const MAX_FILES_AT_ONCE = 30

/** Files sent at the same time; the others wait. */
export const PARALLEL_UPLOADS = 2
