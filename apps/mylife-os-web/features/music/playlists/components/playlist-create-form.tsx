"use client"

import { useState } from "react"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import {
  getMusicPlaylistsValidation,
  PLAYLIST_DESCRIPTION_MAX_LENGTH,
  PLAYLIST_NAME_MAX_LENGTH,
  type ZodValidationCreatePlaylist,
} from "@workspace/shared/schema/music"
import { NS } from "../playlists.constants"

interface Props {
  /** Rejects when the server refuses (its message is already shown), so the text is kept. */
  onCreate: (input: ZodValidationCreatePlaylist) => Promise<void>
  onCancel: () => void
}

export function PlaylistCreateForm({ onCreate, onCancel }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    const parsed = getMusicPlaylistsValidation(locale).zodValidationCreatePlaylist.safeParse({ name, description })
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? t("error.create"))
      return
    }
    setSaving(true)
    try {
      await onCreate(parsed.data)
    } catch {
      // The error toast is already shown.
      setSaving(false)
    }
  }

  return (
    <form
      className="mb-3 space-y-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (!saving) void submit()
      }}
    >
      <Input
        autoFocus
        value={name}
        maxLength={PLAYLIST_NAME_MAX_LENGTH}
        onChange={(e) => setName(e.target.value)}
        placeholder={t("namePlaceholder")}
        aria-label={t("namePlaceholder")}
        className="h-10 rounded-xl"
      />
      <Input
        value={description}
        maxLength={PLAYLIST_DESCRIPTION_MAX_LENGTH}
        onChange={(e) => setDescription(e.target.value)}
        placeholder={t("descriptionPlaceholder")}
        aria-label={t("descriptionPlaceholder")}
        className="h-10 rounded-xl"
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={saving || !name.trim()}>
          {t("create")}
        </Button>
      </div>
    </form>
  )
}
