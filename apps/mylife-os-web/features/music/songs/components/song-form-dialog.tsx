"use client"

import { useEffect, useState } from "react"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  SONG_LYRICS_MAX_LENGTH,
  SONG_TITLE_MAX_LENGTH,
  type ZodValidationCreateSong,
} from "@workspace/shared/schema/music"
import { FormField } from "@/components/common/form-field"
import { FolderSelect } from "@/features/music/folders"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { KEEP_COVER, useSongCover, type CoverChange } from "../hooks/use-song-cover"
import { EMPTY_SONG, toSongFormValues, useSongForm } from "../hooks/use-song-form"
import { NS } from "../songs.constants"
import type { SongDetail } from "../songs.types"
import { SongCoverField } from "./song-cover-field"
import { SongStyleFields } from "./song-style-fields"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The song to edit, or null to write a new one. */
  song: SongDetail | null
  /** The folder a new song starts in. */
  newSongFolderId?: string
  /** Saves the song and returns it (its id is needed for the cover). */
  onSave: (input: ZodValidationCreateSong) => Promise<{ id: string }>
}

/** Write or edit a song: cover, name, folder, style and lyrics. */
export function SongFormDialog({ open, onOpenChange, song, newSongFolderId, onSave }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const lyricsOptional = song !== null && song.versionCount === 0
  const form = useSongForm(locale, lyricsOptional)
  const applyCover = useSongCover()
  const [cover, setCover] = useState<CoverChange>(KEEP_COVER)
  const [coverError, setCoverError] = useState<string | null>(null)
  // A new session (opened, or another song): the cover starts unchanged. Set while rendering,
  // as React recommends for state that follows props, instead of in an effect.
  const [session, setSession] = useState({ open, song })
  if (session.open !== open || session.song !== song) {
    setSession({ open, song })
    setCover(KEEP_COVER)
    setCoverError(null)
  }
  const { errors, isSubmitting, isSubmitted } = form.formState
  const title = form.watch("title") ?? ""
  const lyricsLength = form.watch("lyrics")?.length ?? 0
  const styles = form.watch("styles") ?? [""]
  const styleItemErrors = Object.fromEntries(
    styles.map((_, i) => [i, errors.styles?.[i]?.message]),
  ) as Record<number, string | undefined>

  // Fill the fields each time the dialog opens or gets another song.
  useEffect(() => {
    if (open) form.reset(song ? toSongFormValues(song) : { ...EMPTY_SONG, folderId: newSongFolderId ?? null })
  }, [open, song, newSongFolderId, form])

  const submit = form.handleSubmit(async (values) => {
    let saved: { id: string }
    try {
      saved = await onSave(values)
    } catch {
      // The error toast is already shown; keep the dialog open with the user's text.
      return
    }
    try {
      await applyCover(saved.id, cover)
    } catch {
      // The song itself is saved (a second save would make a copy); the toast says the cover failed.
    }
    onOpenChange(false)
  })

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{song ? t("form.editTitle") : t("form.newTitle")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} noValidate className="space-y-4">
          <SongCoverField
            seed={song?.id ?? "new"}
            title={title}
            savedUrl={song?.cover?.url ?? null}
            change={cover}
            onChange={setCover}
            error={coverError}
            onError={setCoverError}
            disabled={isSubmitting}
          />

          <FormField id="song-title" label={t("form.title")} error={errors.title?.message} required>
            <Input
              id="song-title"
              placeholder={t("form.titlePlaceholder")}
              maxLength={SONG_TITLE_MAX_LENGTH}
              aria-invalid={Boolean(errors.title)}
              {...form.register("title")}
            />
          </FormField>

          <FolderSelect
            id="song-folder"
            value={form.watch("folderId") ?? null}
            onChange={(folderId) => form.setValue("folderId", folderId, { shouldDirty: true })}
            error={errors.folderId?.message}
            disabled={isSubmitting}
          />

          <SongStyleFields
            idPrefix="song"
            styles={styles}
            onChange={(next) => form.setValue("styles", next, { shouldDirty: true, shouldValidate: isSubmitted })}
            error={errors.styles?.message ?? errors.styles?.root?.message}
            itemErrors={styleItemErrors}
            disabled={isSubmitting}
          />

          <FormField id="song-lyrics" label={t("form.lyrics")} error={errors.lyrics?.message} hint={t("form.lyricsHint")} required={!lyricsOptional}>
            {/* Fixed height: long lyrics scroll inside the box instead of stretching the dialog. */}
            <Textarea
              id="song-lyrics"
              placeholder={t("form.lyricsPlaceholder")}
              aria-invalid={Boolean(errors.lyrics)}
              className="field-sizing-fixed h-[40vh] min-h-56 max-h-[70vh] resize-y overflow-y-auto leading-relaxed"
              {...form.register("lyrics")}
            />
            <p className="text-right text-xs tabular-nums text-muted-foreground">
              {t("form.characters", { count: lyricsLength, max: SONG_LYRICS_MAX_LENGTH })}
            </p>
          </FormField>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              <X className="size-4" />
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              <Check className="size-4" />
              {isSubmitting ? t("saving") : t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
