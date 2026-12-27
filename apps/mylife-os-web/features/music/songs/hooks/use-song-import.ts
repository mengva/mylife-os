"use client"

import { useMemo, useState } from "react"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import trpc from "@/lib/trpc/client"
import { getApiErrorMessage } from "@/lib/toast/run-with-toast"
import type { Locale } from "@workspace/shared/locale/common"
import {
  getMusicSongsValidation,
  SONG_IMPORT_MAX_BYTES,
  SONG_IMPORT_MAX_SONGS,
} from "@workspace/shared/schema/music"
import { IMPORT_MAX_DRAFTS, IMPORT_MAX_FILE_MB, IMPORT_MAX_FILES, NS } from "../songs.constants"
import type { DraftErrors, ImportFileError, SongDraft, SongFormValues } from "../songs.types"
import { chunkForImport, fileKind, songFromDocument, songsFromSheet } from "../songs.utils"

let nextKey = 0
const toDraft = (song: SongFormValues, source: string): SongDraft => ({ ...song, source, key: `draft-${++nextKey}` })

/** Word: mammoth turns the file into simple HTML (paragraphs, headings, line breaks). Loaded only when needed. */
async function readWord(file: File): Promise<SongFormValues[]> {
  const { default: mammoth } = await import("mammoth")
  const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, { ignoreEmptyParagraphs: false })
  const song = songFromDocument(value, file.name)
  return song.lyrics ? [song] : []
}

/** Excel: every sheet, one song per row. Loaded only when needed. */
async function readExcel(file: File): Promise<{ sheet: string; songs: SongFormValues[] }[]> {
  const { default: readXlsxFile } = await import("read-excel-file/browser")
  const sheets = await readXlsxFile(file)
  return sheets.map(({ sheet, data }) => ({ sheet, songs: songsFromSheet(data) }))
}

/**
 * Songs read from Word and Excel files, shown for review, then saved. Files are read
 * in the browser; only the text goes to the server, which validates it again.
 */
export function useSongImport(locale: Locale) {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const importMutation = trpc.app.music.songs.importMany.useMutation()

  const [drafts, setDrafts] = useState<SongDraft[]>([])
  const [fileErrors, setFileErrors] = useState<ImportFileError[]>([])
  const [reading, setReading] = useState(false)
  const [saving, setSaving] = useState(false)

  const schema = useMemo(() => getMusicSongsValidation(locale).zodValidationCreateSong, [locale])

  const errors = useMemo(() => {
    const byKey: Record<string, DraftErrors> = {}
    for (const draft of drafts) {
      const result = schema.safeParse({ title: draft.title, styles: draft.styles, lyrics: draft.lyrics })
      if (result.success) continue
      const found: DraftErrors = {}
      for (const issue of result.error.issues) {
        const [field, index] = issue.path
        if (field === "title" || field === "lyrics") found[field] ??= issue.message
        else if (field === "styles" && typeof index === "number") {
          found.styleItems ??= {}
          found.styleItems[index] ??= issue.message
        } else if (field === "styles") found.styles ??= issue.message
      }
      byKey[draft.key] = found
    }
    return byKey
  }, [drafts, schema])

  const addFiles = async (list: FileList | File[]) => {
    const files = [...list].slice(0, IMPORT_MAX_FILES)
    const added: SongDraft[] = []
    const failed: ImportFileError[] = []
    setReading(true)
    try {
      for (const file of files) {
        const kind = fileKind(file.name)
        if (kind === "legacyWord" || kind === "legacyExcel" || kind === "unsupported") {
          failed.push({ fileName: file.name, reason: kind })
          continue
        }
        if (file.size > IMPORT_MAX_FILE_MB * 1024 * 1024) {
          failed.push({ fileName: file.name, reason: "tooLarge" })
          continue
        }
        try {
          if (kind === "docx") {
            const songs = await readWord(file)
            if (songs.length === 0) failed.push({ fileName: file.name, reason: "noSongs" })
            added.push(...songs.map((s) => toDraft(s, file.name)))
          } else {
            const sheets = await readExcel(file)
            const many = sheets.filter((s) => s.songs.length > 0).length > 1
            for (const { sheet, songs } of sheets) {
              added.push(...songs.map((s) => toDraft(s, many ? `${file.name} · ${sheet}` : file.name)))
            }
            if (sheets.every((s) => s.songs.length === 0)) failed.push({ fileName: file.name, reason: "noSongs" })
          }
        } catch {
          failed.push({ fileName: file.name, reason: "unreadable" })
        }
      }
    } finally {
      setReading(false)
    }
    setDrafts((current) => [...current, ...added].slice(0, IMPORT_MAX_DRAFTS))
    setFileErrors(failed)
  }

  const updateDraft = (key: string, patch: Partial<SongFormValues>) =>
    setDrafts((current) => current.map((d) => (d.key === key ? { ...d, ...patch } : d)))

  const removeDraft = (key: string) => setDrafts((current) => current.filter((d) => d.key !== key))

  const reset = () => {
    setDrafts([])
    setFileErrors([])
  }

  /**
   * Saves every draft in requests the server accepts. Songs already saved leave the
   * list, so after an error "Save" again sends only the rest (no duplicates).
   * Returns true when everything was saved.
   */
  const save = async (): Promise<boolean> => {
    if (drafts.length === 0 || Object.keys(errors).length > 0) return false
    setSaving(true)
    let saved = 0
    try {
      const chunks = chunkForImport(drafts, SONG_IMPORT_MAX_SONGS, SONG_IMPORT_MAX_BYTES)
      for (const chunk of chunks) {
        await importMutation.mutateAsync({
          songs: chunk.map(({ title, styles, lyrics }) => ({ title, styles, lyrics })),
        })
        saved += chunk.length
        const done = new Set(chunk.map((d) => d.key))
        setDrafts((current) => current.filter((d) => !done.has(d.key)))
      }
      toast.success(t("importDialog.saved", { count: saved }))
      return true
    } catch (error) {
      toast.error(getApiErrorMessage(error, t("error.save")))
      if (saved > 0) toast.success(t("importDialog.saved", { count: saved }))
      return false
    } finally {
      setSaving(false)
      if (saved > 0) await Promise.all([utils.app.music.songs.invalidate(), utils.app.reports.invalidate()])
    }
  }

  return {
    drafts,
    errors,
    invalidCount: Object.keys(errors).length,
    fileErrors,
    reading,
    saving,
    addFiles,
    updateDraft,
    removeDraft,
    reset,
    save,
  }
}
