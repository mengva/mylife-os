// Translation namespaces (file paths under locales/<locale>/)
export const NS = "music/songs"
export const COMMON_NS = "music/common"
export const FOLDERS_NS = "music/folders"

export const SONGS_PAGE_SIZE = 20
export const SEARCH_DEBOUNCE_MS = 300

/** Files the import accepts (Word and Excel, the current formats only). */
export const IMPORT_ACCEPT = [
  ".docx",
  ".xlsx",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
].join(",")

export const IMPORT_MAX_FILE_MB = 10
export const IMPORT_MAX_FILES = 20
/** Songs one import can hold before saving (they are sent in several requests). */
export const IMPORT_MAX_DRAFTS = 500

/**
 * Excel header names for each column (compared lower-case, without ":", "*" or a
 * number, so "Style 2" is a style column too). A sheet without a matching header row
 * is read as A = name, B = style, C = lyrics.
 */
export const SHEET_HEADERS = {
  title: ["song name", "song title", "name", "title", "song", "ຊື່ເພງ", "ຊື່"],
  style: ["song style", "style", "genre", "ສະໄຕລ໌ເພງ", "ສະໄຕລ໌", "ສະໄຕ", "ແນວເພງ", "ປະເພດເພງ"],
  lyrics: ["lyrics", "lyric", "ເນື້ອເພງ", "ເນື້ອຮ້ອງ"],
} as const

/** Rows searched for the header at the top of a sheet. */
export const SHEET_HEADER_SEARCH_ROWS = 5

/** "Label: value" lines at the top of a Word file that fill in the name or the style. */
export const DOCUMENT_LABELS = {
  title: ["song name", "song title", "title", "name", "ຊື່ເພງ"],
  style: ["song style", "style", "genre", "ສະໄຕລ໌ເພງ", "ສະໄຕລ໌", "ສະໄຕ", "ແນວເພງ"],
  lyrics: ["lyrics", "ເນື້ອເພງ", "ເນື້ອຮ້ອງ"],
} as const
