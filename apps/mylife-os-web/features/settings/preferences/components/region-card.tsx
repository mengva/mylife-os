"use client"

import { Controller, type Control, type FieldErrors } from "react-hook-form"
import { Globe } from "lucide-react"
import { useT } from "next-i18next/client"
import { CURRENCIES, DATE_FORMATS, LOCALES, NS, TIMEZONES, WEEK_STARTS } from "../preferences.constants"
import type { PreferencesFormValues } from "../preferences.types"
import { formatDateExample } from "../preferences.utils"
import { PreferenceSelect } from "./preference-select"

interface Props {
  control: Control<PreferencesFormValues>
  errors: FieldErrors<PreferencesFormValues>
}

export function RegionCard({ control, errors }: Props) {
  const { t } = useT(NS)

  return (
    <section className="space-y-5 rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tint text-primary" aria-hidden="true">
          <Globe className="size-5" />
        </span>
        <div>
          <h2 className="font-semibold">{t("region.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("region.hint")}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={control}
          name="locale"
          render={({ field }) => (
            <PreferenceSelect
              id="pref-locale"
              label={t("region.language")}
              value={field.value}
              onChange={field.onChange}
              error={errors.locale?.message}
              options={LOCALES.map((value) => ({ value, label: t(`language.${value}`) }))}
            />
          )}
        />
        <Controller
          control={control}
          name="currencyCode"
          render={({ field }) => (
            <PreferenceSelect
              id="pref-currency"
              label={t("region.currency")}
              value={field.value}
              onChange={field.onChange}
              error={errors.currencyCode?.message}
              options={CURRENCIES.map((value) => ({ value, label: t(`currency.${value}`) }))}
            />
          )}
        />
        <Controller
          control={control}
          name="timezone"
          render={({ field }) => (
            <PreferenceSelect
              id="pref-timezone"
              label={t("region.timezone")}
              value={field.value}
              onChange={field.onChange}
              error={errors.timezone?.message}
              options={TIMEZONES.map((value) => ({ value, label: value.replace(/_/g, " ") }))}
            />
          )}
        />
        <Controller
          control={control}
          name="dateFormat"
          render={({ field }) => (
            <PreferenceSelect
              id="pref-date-format"
              label={t("region.dateFormat")}
              value={field.value}
              onChange={field.onChange}
              error={errors.dateFormat?.message}
              hint={t("dateExample", { example: formatDateExample(field.value) })}
              options={DATE_FORMATS.map((value) => ({ value, label: value }))}
            />
          )}
        />
        <Controller
          control={control}
          name="weekStartsOn"
          render={({ field }) => (
            <PreferenceSelect
              id="pref-week-start"
              label={t("region.weekStartsOn")}
              value={field.value}
              onChange={field.onChange}
              error={errors.weekStartsOn?.message}
              options={WEEK_STARTS.map((value) => ({ value, label: t(`weekday.${value}`) }))}
            />
          )}
        />
      </div>
    </section>
  )
}
