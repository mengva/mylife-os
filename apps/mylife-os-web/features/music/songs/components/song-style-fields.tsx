"use client"

import { Plus, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { SONG_STYLE_MAX_LENGTH, SONG_STYLES_MAX } from "@workspace/shared/schema/music"
import { NS } from "../songs.constants"

interface Props {
  /** Prefix for the element ids (one form can show several songs). */
  idPrefix: string
  styles: string[]
  onChange: (styles: string[]) => void
  /** Message about the list itself (e.g. too many styles). */
  error?: string
  /** Messages by style box index. */
  itemErrors?: Record<number, string | undefined>
  disabled?: boolean
}

/** A song's styles: one text box per style, with add and remove. Always shows at least one box. */
export function SongStyleFields({ idPrefix, styles, onChange, error, itemErrors, disabled }: Props) {
  const { t } = useT(NS)
  const boxes = styles.length > 0 ? styles : [""]
  const messageId = `${idPrefix}-styles-message`

  const change = (index: number, value: string) => onChange(boxes.map((s, i) => (i === index ? value : s)))
  const remove = (index: number) => {
    const next = boxes.filter((_, i) => i !== index)
    onChange(next.length > 0 ? next : [""])
  }

  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className="mb-1.5 text-sm font-medium">{t("form.styles")}</legend>
      {boxes.map((style, index) => {
        const id = `${idPrefix}-style-${index}`
        const itemError = itemErrors?.[index]
        return (
          <div key={index} className="space-y-1">
            <div className="flex items-start gap-2">
              <Label htmlFor={id} className="sr-only">
                {t("form.styleNumber", { number: index + 1 })}
              </Label>
              <Textarea
                id={id}
                value={style}
                rows={2}
                maxLength={SONG_STYLE_MAX_LENGTH}
                placeholder={index === 0 ? t("form.stylePlaceholder") : t("form.styleMorePlaceholder")}
                aria-invalid={Boolean(itemError || error)}
                aria-describedby={itemError ? `${id}-error` : messageId}
                className="max-h-40 min-h-11 resize-none overflow-y-auto"
                onChange={(e) => change(index, e.target.value)}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => remove(index)}
                disabled={boxes.length === 1 && !style}
                aria-label={t("form.removeStyle", { number: index + 1 })}
                className="mt-1 shrink-0 text-muted-foreground hover:text-destructive"
              >
                <X className="size-4" />
              </Button>
            </div>
            {itemError && (
              <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
                {itemError}
              </p>
            )}
          </div>
        )
      })}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...boxes, ""])}
          disabled={boxes.length >= SONG_STYLES_MAX}
        >
          <Plus className="size-4" />
          {t("form.addStyle")}
        </Button>
        <span className="text-xs tabular-nums text-muted-foreground">
          {t("form.styleCount", { count: boxes.length, max: SONG_STYLES_MAX })}
        </span>
      </div>
      {error ? (
        <p id={messageId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : (
        <p id={messageId} className="text-xs text-muted-foreground">{t("form.styleHint")}</p>
      )}
    </fieldset>
  )
}
