"use client"

import { useState } from "react"
import { Check } from "lucide-react"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { NS, VERSION_NOTE_MAX_LENGTH } from "../versions.constants"

interface Props {
  baseVersion: number
  initialLyrics: string
  onCancel: () => void
  onSave: (lyrics: string, note: string) => void
}

export function VersionEditor({ baseVersion, initialLyrics, onCancel, onSave }: Props) {
  const { t } = useT(NS)
  const [lyrics, setLyrics] = useState(initialLyrics)
  const [note, setNote] = useState("")

  const save = () => {
    const text = lyrics.trim()
    if (!text) {
      toast.error(t("editor.empty"))
      return
    }
    onSave(text, note.trim())
    toast.success(t("editor.saved"))
  }

  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">{t("editor.from", { version: baseVersion })}</p>
      <label className="mb-3.5 block">
        <span className="mb-1.5 block font-medium">{t("editor.lyrics")}</span>
        <Textarea value={lyrics} onChange={(e) => setLyrics(e.target.value)} className="min-h-52 rounded-xl" />
      </label>
      <label className="mb-3.5 block">
        <span className="mb-1.5 block font-medium">{t("editor.note")}</span>
        <Input value={note} maxLength={VERSION_NOTE_MAX_LENGTH} onChange={(e) => setNote(e.target.value)} className="h-10 rounded-xl" />
      </label>
      <div className="flex justify-end gap-2.5">
        <Button variant="outline" onClick={onCancel}>
          {t("editor.cancel")}
        </Button>
        <Button onClick={save}>
          <Check className="size-4" />
          {t("editor.save")}
        </Button>
      </div>
    </div>
  )
}
