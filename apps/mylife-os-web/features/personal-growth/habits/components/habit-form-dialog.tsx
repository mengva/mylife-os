"use client"

import { useState } from "react"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { FormField } from "@/components/common/form-field"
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
  type ZodValidationUpdateHabit,
} from "@workspace/shared/schema/personal-growth"
import { HABIT_ICON_COMPONENT, NS } from "../habits.constants"
import type { Habit } from "../habits.types"

interface Props {
  open: boolean
  today: string
  onOpenChange: (open: boolean) => void
  /** The habit to change; without one the form makes a new habit that starts today. */
  habit?: Habit
  onCreate: (input: ZodValidationCreateHabitInput) => Promise<void>
  onUpdate: (input: ZodValidationUpdateHabit) => Promise<void>
}

type Field = "name" | "frequency" | "targetCount" | "icon" | "startDate"
type Errors = Partial<Record<Field, string>>

export function HabitFormDialog({ open, today, habit, onOpenChange, onCreate, onUpdate }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [name, setName] = useState(habit?.name ?? "")
  const [frequency, setFrequency] = useState<HabitFrequencyValue>(habit?.frequency ?? "DAILY")
  const [targetCount, setTargetCount] = useState(habit && habit.frequency !== "DAILY" ? String(habit.targetCount) : "3")
  const [icon, setIcon] = useState<HabitIcon>(habit?.icon ?? HABIT_DEFAULT_ICON)
  const [startDate, setStartDate] = useState(habit?.startDate ?? today)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const values = {
      name,
      frequency,
      icon,
      targetCount: frequency === "DAILY" ? 1 : Number(targetCount),
      startDate,
    }
    // Same shared schema as the server, with messages in the current language.
    const parsed = getHabitsValidation(locale).zodValidationCreateHabit.safeParse(values)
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
      if (habit) await onUpdate({ id: habit.id, ...values })
      else await onCreate(values)
      onOpenChange(false)
    } catch {
      // The error toast is already shown; keep the dialog open.
    } finally {
      setBusy(false)
    }
  }

  const target = frequency === "DAILY" ? 1 : Number(targetCount)
  const recounted = habit && (frequency !== habit.frequency || target !== habit.targetCount)
  const SelectedIcon = HABIT_ICON_COMPONENT[icon]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t(habit ? "edit" : "newHabit")}</DialogTitle>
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

          {recounted && <p className="text-xs text-muted-foreground">{t("form.recounted")}</p>}

          {habit && (
            <FormField id="h-start" required label={t("form.startDate")} error={errors.startDate}>
              <Input
                id="h-start"
                type="date"
                max={today}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                aria-invalid={!!errors.startDate}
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
