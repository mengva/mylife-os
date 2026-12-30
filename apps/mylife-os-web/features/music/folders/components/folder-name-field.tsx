"use client"

import { useId, useState } from "react"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { getMusicFoldersValidation, SONG_FOLDER_NAME_MAX_LENGTH } from "@workspace/shared/schema/music"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../folders.constants"

interface Props {
  /** The name to change; left out for a new folder. */
  name?: string
  /** Rejects when the server refuses (its message is already shown), so the text is kept. */
  onSave: (name: string) => Promise<unknown>
  onCancel: () => void
}

/** Name of a new or renamed folder. Not a `<form>`: it is also used inside the form of a song. */
export function FolderNameField({ name: saved = "", onSave, onCancel }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const errorId = useId()
  const [name, setName] = useState(saved)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const save = async () => {
    const parsed = getMusicFoldersValidation(locale).zodValidationCreateSongFolder.safeParse({ name })
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? t("error.save"))
    setSaving(true)
    try {
      await onSave(parsed.data.name)
    } catch {
      // The error toast is already shown.
      setSaving(false)
    }
  }

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center gap-2">
        <Input
          autoFocus
          value={name}
          maxLength={SONG_FOLDER_NAME_MAX_LENGTH}
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return
            // Enter saves the folder, not the form around it.
            e.preventDefault()
            if (!saving) void save()
          }}
          placeholder={t("namePlaceholder")}
          aria-label={t("name")}
          aria-invalid={error !== null}
          aria-describedby={error ? errorId : undefined}
          className="min-w-0 flex-1"
        />
        <Button type="button" onClick={() => void save()} disabled={saving || !name.trim()}>
          <Check className="size-4" />
          {t(saved ? "save" : "create")}
        </Button>
        <Button type="button" variant="outline" size="icon" onClick={onCancel} disabled={saving} aria-label={t("cancel")}>
          <X className="size-4" />
        </Button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
