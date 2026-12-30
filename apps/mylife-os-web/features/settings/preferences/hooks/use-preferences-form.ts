"use client"

import { useEffect, useEffectEvent, useMemo, useRef } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useChangeLanguage } from "next-i18next/client"
import { useController, useForm } from "react-hook-form"
import { useTheme } from "@/components/theme/theme-provider"
import {
  DEFAULT_PREFERENCES,
  getSettingsPreferencesValidation,
  type PreferenceThemeValue,
  type ZodValidationUpdatePreferences,
} from "@workspace/shared/schema/settings"
import type { Locale } from "@workspace/shared/locale/common"
import { LOCALE_COOKIE } from "@/lib/i18n/languages"
import { LOCAL_TO_THEME, THEME_TO_LOCAL } from "@/lib/theme/theme-values"
import type { Preferences, PreferencesFormValues } from "../preferences.types"
import { toFormValues } from "../preferences.utils"

/** Schema defaults, used until the saved preferences arrive. */
const DEFAULT_FORM_SOURCE: Preferences = { ...DEFAULT_PREFERENCES, updatedAt: null }

/**
 * Preferences form validated with the shared schema. It starts with the language and theme in
 * use. The theme is previewed at once through the existing ThemeProvider; the language is
 * switched after a successful save.
 */
export function usePreferencesForm(
  preferences: Preferences | undefined,
  locale: Locale,
  onSave: (input: ZodValidationUpdatePreferences) => Promise<Preferences>
) {
  const { theme: activeTheme, setTheme } = useTheme()
  const themeInUse = LOCAL_TO_THEME[activeTheme]
  const changeLanguage = useChangeLanguage(LOCALE_COOKIE)
  const schema = useMemo(() => getSettingsPreferencesValidation(locale).zodValidationUpdatePreferences, [locale])

  const form = useForm<PreferencesFormValues, unknown, ZodValidationUpdatePreferences>({
    resolver: zodResolver(schema),
    // Never undefined: the page renders the fields before the reset effect below runs.
    defaultValues: toFormValues(preferences ?? DEFAULT_FORM_SOURCE, { locale, theme: themeInUse }),
  })
  const { isSubmitting } = form.formState
  // The theme has buttons instead of an input: without this, resetField does not know the field.
  useController({ control: form.control, name: "theme" })

  const fillForm = useEffectEvent(() => {
    // A save fills the form itself, after it has the new language too.
    if (preferences && !isSubmitting) form.reset(toFormValues(preferences, { locale, theme: themeInUse }))
  })
  useEffect(() => {
    fillForm()
  }, [preferences])

  /** Theme in use before any preview; restored on discard, updated on save. */
  const themeBeforePreview = useRef(activeTheme)

  // Changed in the menus at the top while this page is open: the form follows, other changes stay.
  useEffect(() => {
    if (form.getValues("locale") !== locale) form.resetField("locale", { defaultValue: locale })
  }, [locale, form])
  useEffect(() => {
    // A preview has set the field already.
    if (form.getValues("theme") === themeInUse) return
    form.resetField("theme", { defaultValue: themeInUse })
    themeBeforePreview.current = THEME_TO_LOCAL[themeInUse]
  }, [themeInUse, form])

  const previewTheme = (value: PreferenceThemeValue) => {
    form.setValue("theme", value, { shouldDirty: true })
    setTheme(THEME_TO_LOCAL[value])
  }

  const onValid = async (values: ZodValidationUpdatePreferences) => {
    try {
      const saved = await onSave(values)
      form.reset(toFormValues(saved, values))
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
    form.reset(toFormValues(preferences, { locale, theme: LOCAL_TO_THEME[themeBeforePreview.current] }))
    setTheme(themeBeforePreview.current)
  }

  return { form, submit, reset, previewTheme }
}
