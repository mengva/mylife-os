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
import type { SongFormValues } from "../songs.types"

/** A new song starts with one empty style box. */
export const EMPTY_SONG: SongFormValues = { title: "", styles: [""], lyrics: "" }

/** Values of a saved song, for editing. */
export const toSongFormValues = (song: { title: string; styles: string[]; lyrics: string }): SongFormValues => ({
  title: song.title,
  styles: song.styles.length > 0 ? [...song.styles] : [""],
  lyrics: song.lyrics,
})

/**
 * Song editor validated with the shared schema (the same one the server uses).
 * The form holds every style box; the schema drops empty and repeated styles.
 */
export function useSongForm(locale: Locale) {
  const schema = useMemo(() => getMusicSongsValidation(locale).zodValidationCreateSong, [locale])
  return useForm<ZodValidationCreateSongInput, unknown, ZodValidationCreateSong>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_SONG,
  })
}
