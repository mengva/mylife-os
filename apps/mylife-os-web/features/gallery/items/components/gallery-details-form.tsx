"use client"

import { useState } from "react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { getGalleryValidation } from "@workspace/shared/schema/gallery"
import { FormField } from "@/components/common/form-field"
import { todayDateOnly } from "@/lib/dates/dates"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../items.constants"
import type { GalleryItem, GalleryItemChanges } from "../items.types"
import { changesOf, detailsOf } from "../items.utils"

interface Props {
  item: GalleryItem
  isSaving: boolean
  onCancel: () => void
  onSave: (changes: GalleryItemChanges) => Promise<void>
}

/** Caption and date of one photo or video. */
export function GalleryDetailsForm({ item, isSaving, onCancel, onSave }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [details, setDetails] = useState(() => detailsOf(item))
  const [errors, setErrors] = useState<{ caption?: string; takenAt?: string }>({})
  const set = (values: Partial<typeof details>) => setDetails((current) => ({ ...current, ...values }))

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const changes = changesOf(item, details)
    if (Object.keys(changes).length === 0) return onCancel()
    const result = getGalleryValidation(locale).zodValidationUpdateGalleryItem.safeParse({ id: item.id, ...changes })
    if (!result.success) {
      const { caption, takenAt } = result.error.flatten().fieldErrors
      return setErrors({ caption: caption?.[0], takenAt: takenAt?.[0] })
    }
    setErrors({})
    // The error toast is already shown; the form stays open.
    void onSave(changes).catch(() => undefined)
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <FormField id="gallery-caption" label={t("caption")} error={errors.caption}>
        <Textarea
          id="gallery-caption"
          rows={2}
          value={details.caption}
          disabled={isSaving}
          aria-invalid={Boolean(errors.caption)}
          onChange={(event) => set({ caption: event.target.value })}
        />
      </FormField>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField id="gallery-day" label={t("takenDay")} error={errors.takenAt}>
          <Input
            id="gallery-day"
            type="date"
            max={todayDateOnly()}
            value={details.day}
            disabled={isSaving}
            aria-invalid={Boolean(errors.takenAt)}
            onChange={(event) => set({ day: event.target.value })}
          />
        </FormField>
        <FormField id="gallery-time" label={t("takenTime")}>
          <Input
            id="gallery-time"
            type="time"
            value={details.time}
            disabled={isSaving}
            onChange={(event) => set({ time: event.target.value })}
          />
        </FormField>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={isSaving} onClick={onCancel}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={isSaving}>
          {t("save")}
        </Button>
      </div>
    </form>
  )
}
