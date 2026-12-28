"use client"

import { useMemo } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import {
  getMusicSongsValidation,
  type ZodValidationCreateSong,
  type ZodValidationCreateSongInput,
} from "@workspace/shared/schema/music"
import type { Locale } from "@workspace/shared/locale/common"
import type { SongDetail, SongEditorValues } from "../songs.types"

/** A new song starts with one empty style box. */
export const EMPTY_SONG: SongEditorValues = { title: "", styles: [""], lyrics: "", folderId: null }

/** Values of a saved song, for editing. */
export const toSongFormValues = (song: Pick<SongDetail, "title" | "styles" | "lyrics" | "folder">): SongEditorValues => ({
  title: song.title,
  styles: song.styles.length > 0 ? [...song.styles] : [""],
  lyrics: song.lyrics,
  folderId: song.folder?.id ?? null,
})

/**
 * Song editor validated with the shared schema (the same one the server uses).
 * The form holds every style box; the schema drops empty and repeated styles.
 * `lyricsOptional`: the song was made from an audio file and has no lyrics yet.
 */
export function useSongForm(locale: Locale, lyricsOptional: boolean) {
  const schema = useMemo(() => {
    const { zodValidationCreateSong, zodValidationSongWithoutLyricsForm } = getMusicSongsValidation(locale)
    return lyricsOptional ? zodValidationSongWithoutLyricsForm : zodValidationCreateSong
  }, [locale, lyricsOptional])
  return useForm<ZodValidationCreateSongInput, unknown, ZodValidationCreateSong>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_SONG,
  })
}
