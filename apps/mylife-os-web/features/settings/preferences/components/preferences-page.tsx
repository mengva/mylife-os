"use client"

import { Check, RotateCcw } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Loading } from "@/components/common/loading"
import type { Locale } from "@/server/packages/locale/common"
import { usePreferences } from "../hooks/use-preferences"
import { usePreferencesForm } from "../hooks/use-preferences-form"
import { NS } from "../preferences.constants"
import { formatDateTime } from "../preferences.utils"
import { AppearanceCard } from "./appearance-card"
import { RegionCard } from "./region-card"

export default function PreferencesPage() {
  const { t, i18n } = useT(NS)
  const locale: Locale = i18n.language?.startsWith("lo") ? "lo" : "en"
  const { preferences, loading, error, saving, update } = usePreferences()
  const { form, submit, reset, previewTheme } = usePreferencesForm(preferences, locale, update)
  const {
    control,
    watch,
    formState: { errors, isDirty },
  } = form

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </header>

      {loading ? (
        <Loading />
      ) : error || !preferences ? (
        <p className="rounded-2xl border border-border bg-card p-10 text-center text-destructive">{t("error.load")}</p>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <AppearanceCard theme={watch("theme")} locale={locale} onThemeChange={previewTheme} />
            <RegionCard control={control} errors={errors} />
          </div>

          <div className="flex flex-col-reverse gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-end">
            <p className="text-sm text-muted-foreground sm:mr-auto">
              {preferences.updatedAt
                ? t("lastSaved", { date: formatDateTime(preferences.updatedAt, locale) })
                : t("notSavedYet")}
            </p>
            <Button type="button" variant="outline" onClick={reset} disabled={!isDirty || saving}>
              <RotateCcw className="size-4" />
              {t("reset")}
            </Button>
            <Button type="submit" disabled={!isDirty || saving}>
              <Check className="size-4" />
              {t("save")}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
