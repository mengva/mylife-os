"use client"

import { useEffect, useMemo } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import {
  getDashboardValidation,
  type ZodValidationDashboardSummary,
  type ZodValidationDashboardSummaryInput,
} from "@workspace/shared/schema/dashboard"
import { NS } from "../overview.constants"
import type { DashboardPeriod } from "../overview.types"
import { last30DaysPeriod, thisMonthPeriod, toInputDate } from "../overview.utils"
import { DateTextInput } from "./date-text-input"

interface Props {
  period: DashboardPeriod
  onApply: (period: DashboardPeriod) => void
  disabled?: boolean
}

const toFormValues = (period: DashboardPeriod) => ({
  startDate: toInputDate(period.startDate),
  endDate: toInputDate(period.endDate),
})

/** Start / end date inputs ("YYYY/MM/DD"), validated with the shared dashboard schema (en / lo messages). */
export function DashboardPeriodFilter({ period, onApply, disabled }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const resolver = useMemo(
    () => zodResolver(getDashboardValidation(locale).zodValidationDashboardSummary),
    [locale],
  )
  const { control, handleSubmit, reset, trigger, formState } = useForm<
    ZodValidationDashboardSummaryInput,
    unknown,
    ZodValidationDashboardSummary
  >({ resolver, defaultValues: toFormValues(period) })
  const errors = formState.errors

  // Show the applied period (e.g. after a preset) in the inputs.
  useEffect(() => {
    reset(toFormValues(period))
  }, [period, reset])

  // Re-translate visible errors when the language changes.
  useEffect(() => {
    if (formState.isSubmitted) void trigger()
  }, [resolver, formState.isSubmitted, trigger])

  const submit = handleSubmit((values) => onApply({ startDate: values.startDate, endDate: values.endDate }))
  const error = errors.startDate?.message ?? errors.endDate?.message

  return (
    <form onSubmit={submit} noValidate className="space-y-1.5" aria-label={t("period.label")}>
      <div className="flex flex-wrap items-end gap-2">
        {(["startDate", "endDate"] as const).map((name) => (
          <div key={name} className="space-y-1">
            <Label htmlFor={`dashboard-${name}`} className="text-xs text-muted-foreground">
              {t(name === "startDate" ? "period.start" : "period.end")}
            </Label>
            <Controller
              control={control}
              name={name}
              render={({ field }) => (
                <DateTextInput
                  id={`dashboard-${name}`}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  invalid={!!errors[name]}
                  describedBy={errors[name] ? "dashboard-period-error" : undefined}
                  placeholder={t("period.placeholder")}
                  pickerLabel={t("period.openPicker")}
                />
              )}
            />
          </div>
        ))}
        <Button type="submit" className="h-9" disabled={disabled}>
          {t("period.apply")}
        </Button>
        <div className="flex gap-1">
          <Button type="button" variant="ghost" className="h-9" onClick={() => onApply(thisMonthPeriod())}>
            {t("period.thisMonth")}
          </Button>
          <Button type="button" variant="ghost" className="h-9" onClick={() => onApply(last30DaysPeriod())}>
            {t("period.last30Days")}
          </Button>
        </div>
      </div>
      {error && (
        <p id="dashboard-period-error" role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  )
}
