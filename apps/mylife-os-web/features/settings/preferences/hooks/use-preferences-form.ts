"use client"

import { useEffect, useMemo, useRef } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useChangeLanguage } from "next-i18next/client"
import { useForm } from "react-hook-form"
import { useTheme } from "@/components/theme/theme-provider"
import {
  DEFAULT_PREFERENCES,
  getSettingsPreferencesValidation,
  type PreferenceThemeValue,
  type ZodValidationUpdatePreferences,
} from "@workspace/shared/schema/settings"
import type { Locale } from "@workspace/shared/locale/common"
import { LOCALE_COOKIE } from "@/lib/i18n/languages"
import { THEME_TO_LOCAL } from "../preferences.constants"
import type { Preferences, PreferencesFormValues } from "../preferences.types"
import { toFormValues } from "../preferences.utils"

/** Schema defaults, used until the saved preferences arrive. */
const DEFAULT_FORM_SOURCE: Preferences = { ...DEFAULT_PREFERENCES, updatedAt: null }

/**
 * Preferences form validated with the shared schema. The theme is previewed at once
 * through the existing ThemeProvider; the language is switched after a successful save.
 */
export function usePreferencesForm(
  preferences: Preferences | undefined,
  locale: Locale,
  onSave: (input: ZodValidationUpdatePreferences) => Promise<Preferences>
) {
  const { theme: activeTheme, setTheme } = useTheme()
  const changeLanguage = useChangeLanguage(LOCALE_COOKIE)
  const schema = useMemo(() => getSettingsPreferencesValidation(locale).zodValidationUpdatePreferences, [locale])

  const form = useForm<PreferencesFormValues, unknown, ZodValidationUpdatePreferences>({
    resolver: zodResolver(schema),
    // Never undefined: the page renders the fields before the reset effect below runs.
    defaultValues: toFormValues(preferences ?? DEFAULT_FORM_SOURCE),
  })

  useEffect(() => {
    if (preferences) form.reset(toFormValues(preferences))
  }, [preferences, form])

  /** Theme in use before any preview; restored on discard, updated on save. */
  const themeBeforePreview = useRef(activeTheme)

  const previewTheme = (value: PreferenceThemeValue) => {
    form.setValue("theme", value, { shouldDirty: true })
    setTheme(THEME_TO_LOCAL[value])
  }

  const onValid = async (values: ZodValidationUpdatePreferences) => {
    try {
      const saved = await onSave(values)
      form.reset(toFormValues(saved))
      themeBeforePreview.current = THEME_TO_LOCAL[values.theme]
      setTheme(themeBeforePreview.current)
      if (values.locale !== locale) {
        await changeLanguage(values.locale)
        document.documentElement.setAttribute("lang", values.locale)
      }
    } catch {
      // The error toast is already shown; keep the user's choices.
    }
  }

  /** Runs handleSubmit at submit time (not during render). */
  const submit = (event?: React.BaseSyntheticEvent) => form.handleSubmit(onValid)(event)

  const reset = () => {
    if (!preferences) return
    form.reset(toFormValues(preferences))
    setTheme(themeBeforePreview.current)
  }

  return { form, submit, reset, previewTheme }
}
