"use client"

import { useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Controller, useForm, useWatch } from "react-hook-form"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { Textarea } from "@workspace/ui/components/textarea"
import {
    GOAL_PROGRESS_MAX,
    GOAL_PROGRESS_MIN,
    GOAL_PROGRESS_STEP,
    getGoalsValidation,
    type ZodValidationCreateGoal,
    type ZodValidationCreateGoalInput,
} from "@workspace/shared/schema/personal-growth"
import { fieldMessageId, FormField } from "@/components/common/form-field"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS, STATUSES } from "../goals.constants"
import { todayDateOnly } from "@/lib/dates/dates"
import { toDateInput } from "../goals.utils"
import type { Goal, GoalInput, GoalStatus } from "../goals.types"

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    goal: Goal | null
    onSave: (input: GoalInput) => Promise<void>
}

const toFormValues = (goal: Goal | null): ZodValidationCreateGoalInput => ({
    title: goal?.title ?? "",
    description: goal?.description ?? "",
    status: goal?.status ?? "NOT_STARTED",
    startDate: goal ? toDateInput(goal.startDate) : todayDateOnly(),
    targetDate: toDateInput(goal?.targetDate),
    progress: goal?.progress ?? 0,
})

export function GoalFormDialog({ open, onOpenChange, goal, onSave }: Props) {
    const { t } = useT(NS)
    const statusItems = STATUSES.map((value) => ({ value, label: t(`status.${value}`) }))
    const locale = useAppLocale()

    // Same shared schema as the server, with messages in the current language.
    const form = useForm<ZodValidationCreateGoalInput, unknown, ZodValidationCreateGoal>({
        resolver: zodResolver(getGoalsValidation(locale).zodValidationCreateGoal),
        defaultValues: toFormValues(goal),
    })
    const { errors, isSubmitting: busy } = form.formState
    const progress = useWatch({ control: form.control, name: "progress" })

    // Fill the fields each time the dialog opens or gets another goal.
    useEffect(() => {
        if (open) form.reset(toFormValues(goal))
    }, [open, goal, form])

    const submit = form.handleSubmit(async (values) => {
        try {
            await onSave({
                ...values,
                description: values.description || null,
                startDate: values.startDate || null,
                targetDate: values.targetDate || null,
            })
            onOpenChange(false)
        } catch {
            // The error toast is already shown; keep the dialog open.
        }
    })

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>{goal ? t("edit") : t("newGoal")}</DialogTitle>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4" noValidate>
                    <FormField id="g-title" required label={t("form.title")} error={errors.title?.message}>
                        <Input id="g-title" {...form.register("title")} aria-invalid={!!errors.title} />
                    </FormField>

                    <FormField id="g-desc" label={t("form.description")} error={errors.description?.message}>
                        <Textarea id="g-desc" {...form.register("description")} aria-invalid={!!errors.description} rows={3} />
                    </FormField>

                    <FormField id="g-status" label={t("form.status")} error={errors.status?.message}>
                        <Controller
                            control={form.control}
                            name="status"
                            render={({ field }) => (
                                <Select items={statusItems} value={field.value} onValueChange={(v) => field.onChange(v as GoalStatus)}>
                                    <SelectTrigger
                                        id="g-status"
                                        aria-invalid={errors.status ? true : undefined}
                                        aria-describedby={errors.status ? fieldMessageId("g-status") : undefined}
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {statusItems.map((item) => (
                                            <SelectItem key={item.value} value={item.value}>
                                                {item.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </FormField>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField id="g-start" label={t("form.start")} error={errors.startDate?.message}>
                            <Input id="g-start" type="date" {...form.register("startDate")} aria-invalid={!!errors.startDate} />
                        </FormField>
                        <FormField id="g-target" label={t("form.target")} error={errors.targetDate?.message}>
                            <Input id="g-target" type="date" {...form.register("targetDate")} aria-invalid={!!errors.targetDate} />
                        </FormField>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="g-progress">
                            {t("form.progress")}: <b>{progress}%</b>
                        </Label>
                        <input
                            id="g-progress"
                            type="range"
                            min={GOAL_PROGRESS_MIN}
                            max={GOAL_PROGRESS_MAX}
                            step={GOAL_PROGRESS_STEP}
                            {...form.register("progress", { valueAsNumber: true })}
                            className="h-7 w-full cursor-pointer accent-primary"
                        />
                    </div>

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
