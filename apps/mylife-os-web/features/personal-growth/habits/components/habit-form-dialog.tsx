"use client"

import { useState } from "react"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { FormField } from "@/components/finance/form-field"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import {
  HABIT_DEFAULT_ICON,
  HABIT_FREQUENCIES,
  HABIT_ICONS,
  HABIT_TARGET_MAX,
  HABIT_TARGET_MIN,
  getHabitsValidation,
  type HabitFrequencyValue,
  type HabitIcon,
  type ZodValidationCreateHabitInput,
} from "@/server/packages/schema/personal-growth"
import { HABIT_ICON_COMPONENT, NS } from "../habits.constants"

interface Props {
  open: boolean
  today: string
  onOpenChange: (open: boolean) => void
  onSave: (input: ZodValidationCreateHabitInput) => Promise<void>
}

type Errors = Partial<Record<"name" | "targetCount", string>>

export function HabitFormDialog({ open, today, onOpenChange, onSave }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [name, setName] = useState("")
  const [frequency, setFrequency] = useState<HabitFrequencyValue>("DAILY")
  const [targetCount, setTargetCount] = useState("3")
  const [icon, setIcon] = useState<HabitIcon>(HABIT_DEFAULT_ICON)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const input: ZodValidationCreateHabitInput = {
      name,
      frequency,
      icon,
      targetCount: frequency === "DAILY" ? 1 : Number(targetCount),
      startDate: today,
    }
    // Same shared schema as the server, with messages in the current language.
    const parsed = getHabitsValidation(locale).zodValidationCreateHabit.safeParse(input)
    if (!parsed.success) {
      const next: Errors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if ((key === "name" || key === "targetCount") && !next[key]) next[key] = issue.message
      }
      setErrors(next)
      return
    }
    setBusy(true)
    try {
      await onSave(input)
      onOpenChange(false)
    } catch {
      // The error toast is already shown; keep the dialog open.
    } finally {
      setBusy(false)
    }
  }

  const SelectedIcon = HABIT_ICON_COMPONENT[icon]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("newHabit")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormField id="h-name" required label={t("form.name")} error={errors.name}>
            <Input id="h-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} autoFocus />
          </FormField>

          <FormField id="h-frequency" label={t("form.frequency")}>
            <NativeSelect
              id="h-frequency"
              className="w-full"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as HabitFrequencyValue)}
            >
              {HABIT_FREQUENCIES.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {t(`frequency.${value}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>

          {frequency !== "DAILY" && (
            <FormField id="h-target" required label={t("form.target")} error={errors.targetCount}>
              <Input
                id="h-target"
                type="number"
                inputMode="numeric"
                min={HABIT_TARGET_MIN}
                max={HABIT_TARGET_MAX}
                value={targetCount}
                onChange={(e) => setTargetCount(e.target.value)}
                aria-invalid={!!errors.targetCount}
              />
            </FormField>
          )}

          <FormField id="h-icon" label={t("form.icon")}>
            <div className="flex items-center gap-2">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
                <SelectedIcon className="size-4" aria-hidden />
              </div>
              <NativeSelect id="h-icon" className="w-full" value={icon} onChange={(e) => setIcon(e.target.value as HabitIcon)}>
                {HABIT_ICONS.map((value) => (
                  <NativeSelectOption key={value} value={value}>
                    {t(`icons.${value}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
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
