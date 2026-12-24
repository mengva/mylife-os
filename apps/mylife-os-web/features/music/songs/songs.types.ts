import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type SongsOutputs = inferRouterOutputs<AppRouter>["app"]["music"]["songs"]

export type SongSummary = SongsOutputs["list"]["items"][number]
export type SongDetail = SongsOutputs["get"]

/** Form values of the song editor: one entry per style box (an empty box is allowed). */
export type SongFormValues = { title: string; styles: string[]; lyrics: string }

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
