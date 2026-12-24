"use client"

import { FileText, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { SONG_TITLE_MAX_LENGTH } from "@workspace/shared/schema/music"
import { FormField } from "@/components/common/form-field"
import { NS } from "../songs.constants"
import type { DraftErrors, SongDraft, SongFormValues } from "../songs.types"
import { SongStyleFields } from "./song-style-fields"

interface Props {
  draft: SongDraft
  errors: DraftErrors | undefined
  disabled: boolean
  onChange: (patch: Partial<SongFormValues>) => void
  onRemove: () => void
}

/** One song read from a file, editable before the import is saved. */
export function SongDraftCard({ draft, errors, disabled, onChange, onRemove }: Props) {
  const { t } = useT(NS)
  const id = (field: string) => `${draft.key}-${field}`

  return (
    <article className={cn("space-y-3 rounded-2xl border bg-card p-4", errors ? "border-destructive" : "border-border")}>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <FileText className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate">{t("importDialog.from", { source: draft.source })}</span>
        <Button type="button" variant="ghost" size="icon" onClick={onRemove} disabled={disabled} aria-label={t("importDialog.remove")}>
          <X className="size-4" />
        </Button>
      </div>

      <FormField id={id("title")} label={t("form.title")} error={errors?.title} required>
        <Input
          id={id("title")}
          value={draft.title}
          maxLength={SONG_TITLE_MAX_LENGTH}
          disabled={disabled}
          aria-invalid={Boolean(errors?.title)}
          onChange={(e) => onChange({ title: e.target.value })}
        />
      </FormField>

      <SongStyleFields
        idPrefix={draft.key}
        styles={draft.styles}
        onChange={(styles) => onChange({ styles })}
        error={errors?.styles}
        itemErrors={errors?.styleItems}
        disabled={disabled}
      />

      <FormField id={id("lyrics")} label={t("form.lyrics")} error={errors?.lyrics} required>
        <Textarea
          id={id("lyrics")}
          value={draft.lyrics}
          disabled={disabled}
          aria-invalid={Boolean(errors?.lyrics)}
          className="field-sizing-fixed h-48 resize-y overflow-y-auto leading-relaxed"
          onChange={(e) => onChange({ lyrics: e.target.value })}
        />
      </FormField>
    </article>
  )
}
