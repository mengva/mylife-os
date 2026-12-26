"use client"

import { useState } from "react"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { FormField } from "@/components/finance/form-field"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import {
  LEARNING_MAX_MINUTES,
  LEARNING_MIN_MINUTES,
  getLearningValidation,
  type ZodValidationCreateLearningInput,
  type ZodValidationUpdateLearning,
} from "@workspace/shared/schema/personal-growth"
import { DEFAULT_MINUTES, NS } from "../learning.constants"
import type { LearningRecord } from "../learning.types"

type Field = "title" | "topic" | "durationMinutes" | "learnedAt" | "resourceUrl" | "description"
type Errors = Partial<Record<Field, string>>

interface Props {
  open: boolean
  today: string
  /** Existing topics, offered as suggestions. */
  topics: string[]
  onOpenChange: (open: boolean) => void
  /** The record to change; without one the form makes a new record. */
  record?: LearningRecord
  onCreate: (input: ZodValidationCreateLearningInput) => Promise<void>
  onUpdate: (input: ZodValidationUpdateLearning) => Promise<void>
}

export function LearningFormDialog({ open, today, topics, record, onOpenChange, onCreate, onUpdate }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [title, setTitle] = useState(record?.title ?? "")
  const [topic, setTopic] = useState(record?.topic ?? "")
  const [minutes, setMinutes] = useState(String(record ? record.durationMinutes || "" : DEFAULT_MINUTES))
  const [learnedAt, setLearnedAt] = useState(record?.learnedAt ?? today)
  const [resourceUrl, setResourceUrl] = useState(record?.resourceUrl ?? "")
  const [description, setDescription] = useState(record?.description ?? "")
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const values = {
      title,
      topic: topic.trim() || null,
      durationMinutes: minutes === "" ? Number.NaN : Number(minutes),
      learnedAt,
      resourceUrl: resourceUrl.trim() || null,
      description: description.trim() || null,
    }
    // Same shared schema as the server, with messages in the current language.
    const parsed = getLearningValidation(locale).zodValidationCreateLearning.safeParse(values)
    if (!parsed.success) {
      const next: Errors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as Field
        if (!next[key]) next[key] = issue.message
      }
      setErrors(next)
      return
    }
    setBusy(true)
    try {
      if (record) await onUpdate({ id: record.id, ...values })
      else await onCreate(values)
      onOpenChange(false)
    } catch {
      // The error toast is already shown; keep the dialog open.
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t(record ? "edit" : "newRecord")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormField id="l-title" required label={t("form.title")} error={errors.title}>
            <Input id="l-title" value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errors.title} autoFocus />
          </FormField>

          <FormField id="l-topic" label={t("form.topic")} error={errors.topic} hint={t("form.topicHint")}>
            <Input id="l-topic" list="l-topic-options" value={topic} onChange={(e) => setTopic(e.target.value)} aria-invalid={!!errors.topic} />
            <datalist id="l-topic-options">
              {topics.map((value) => (
                <option key={value} value={value} />
              ))}
            </datalist>
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="l-minutes" required label={t("form.minutes")} error={errors.durationMinutes}>
              <Input
                id="l-minutes"
                type="number"
                inputMode="numeric"
                min={LEARNING_MIN_MINUTES}
                max={LEARNING_MAX_MINUTES}
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                aria-invalid={!!errors.durationMinutes}
              />
            </FormField>
            <FormField id="l-date" required label={t("form.date")} error={errors.learnedAt}>
              <Input
                id="l-date"
                type="date"
                max={today}
                value={learnedAt}
                onChange={(e) => setLearnedAt(e.target.value)}
                aria-invalid={!!errors.learnedAt}
              />
            </FormField>
          </div>

          <FormField id="l-url" label={t("form.url")} error={errors.resourceUrl}>
            <Input
              id="l-url"
              type="url"
              inputMode="url"
              placeholder="https://"
              value={resourceUrl}
              onChange={(e) => setResourceUrl(e.target.value)}
              aria-invalid={!!errors.resourceUrl}
            />
          </FormField>

          <FormField id="l-notes" label={t("form.notes")} error={errors.description}>
            <Textarea id="l-notes" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} aria-invalid={!!errors.description} />
          </FormField>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              <X className="size-4" />
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={busy}>
              <Check className="size-4" />
              {t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
