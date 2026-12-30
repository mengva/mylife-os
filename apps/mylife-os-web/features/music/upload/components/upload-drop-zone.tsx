"use client"

import { useRef, useState } from "react"
import { CloudUpload } from "lucide-react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { MEDIA_AUDIO_FORMATS, MEDIA_AUDIO_MAX_MB, MEDIA_AUDIO_TYPES_LABEL } from "@workspace/shared/schema/media"
import { NS } from "../upload.constants"

const ACCEPT = MEDIA_AUDIO_FORMATS.map((format) => `.${format}`).join(",")

export function UploadDropZone({ onFiles }: { onFiles: (files: FileList) => void }) {
  const { t } = useT(NS)
  const inputRef = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  return (
    <section className="rounded-2xl bg-card p-5">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragEnter={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files)
        }}
        className={cn(
          "w-full rounded-2xl border-2 border-dashed px-5 py-9 text-center text-muted-foreground transition-colors",
          "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          over
            ? "border-primary bg-brand-soft text-foreground"
            : "border-border bg-muted hover:border-primary hover:bg-brand-soft hover:text-foreground",
        )}
      >
        <span className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-brand-soft text-primary">
          <CloudUpload className="size-7" />
        </span>
        <b className="block text-[17px] text-foreground [font-family:var(--ui-display)]">{t("drop.title")}</b>
        <span>{t("drop.hint", { types: MEDIA_AUDIO_TYPES_LABEL, max: MEDIA_AUDIO_MAX_MB })}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files)
          e.target.value = ""
        }}
      />
    </section>
  )
}
