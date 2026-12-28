import type { RouterOutputs } from "@/lib/trpc/types"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type SongsOutputs = RouterOutputs["app"]["music"]["songs"]

export type SongSummary = SongsOutputs["list"]["items"][number]
export type SongDetail = SongsOutputs["get"]

/** Form values of the song editor: one entry per style box (an empty box is allowed). */
export type SongFormValues = { title: string; styles: string[]; lyrics: string }

/** The song editor also chooses the folder; null = in no folder. */
export type SongEditorValues = SongFormValues & { folderId: string | null }

/** A song read from a file, still editable before it is saved. */
export interface SongDraft extends SongFormValues {
  /** Stable id for React lists. */
  key: string
  /** File (and sheet) the song came from. */
  source: string
}

/** A file the import could not read, with the reason as a translation key. */
export interface ImportFileError {
  fileName: string
  reason: "legacyWord" | "legacyExcel" | "unsupported" | "tooLarge" | "unreadable" | "noSongs"
}

/** First validation message per field of one draft; `styleItems` by style box index. */
export interface DraftErrors {
  title?: string
  lyrics?: string
  /** About the list itself (e.g. too many styles). */
  styles?: string
  styleItems?: Record<number, string>
}
