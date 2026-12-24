"use client"

import { useState } from "react"
import { Check, Loader2 } from "lucide-react"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import {
  getMusicVersionsValidation,
  SONG_LYRICS_MAX_LENGTH,
  VERSION_NOTE_MAX_LENGTH,
  type ZodValidationCreateSongVersion,
} from "@workspace/shared/schema/music"
import { NS } from "../versions.constants"

interface Props {
  songId: string
  /** null = the song has no version yet. */
  baseVersion: number | null
  initialLyrics: string
  onCancel: () => void
  /** Rejects when the server refuses (its message is already shown), so the text is kept. */
  onSave: (input: ZodValidationCreateSongVersion) => Promise<void>
}

export function VersionEditor({ songId, baseVersion, initialLyrics, onCancel, onSave }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [lyrics, setLyrics] = useState(initialLyrics)
  const [note, setNote] = useState("")
  const [saving, setSaving] = useState(false)

  const save = async () => {
    const parsed = getMusicVersionsValidation(locale).zodValidationCreateSongVersion.safeParse({ songId, lyrics, note })
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? t("error.save"))
      return
    }
    setSaving(true)
    try {
      await onSave(parsed.data)
    } catch {
      // The error toast is already shown.
      setSaving(false)
    }
  }

  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">
        {baseVersion === null ? t("editor.first") : t("editor.from", { version: baseVersion })}
      </p>
      <label className="mb-3.5 block">
        <span className="mb-1.5 block font-medium">{t("editor.lyrics")}</span>
        <Textarea
          value={lyrics}
          maxLength={SONG_LYRICS_MAX_LENGTH}
          onChange={(e) => setLyrics(e.target.value)}
          className="min-h-52 rounded-xl"
        />
      </label>
      <label className="mb-3.5 block">
        <span className="mb-1.5 block font-medium">{t("editor.note")}</span>
        <Input value={note} maxLength={VERSION_NOTE_MAX_LENGTH} onChange={(e) => setNote(e.target.value)} className="h-10 rounded-xl" />
      </label>
      <div className="flex justify-end gap-2.5">
        <Button variant="outline" onClick={onCancel} disabled={saving}>
          {t("editor.cancel")}
        </Button>
        <Button onClick={() => void save()} disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
          {t("editor.save")}
        </Button>
      </div>
    </div>
  )
}
