"use client"

import { useEffect, useMemo } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { getSettingsProfileValidation, type ZodValidationUpdateProfile } from "@/server/packages/schema/settings"
import type { Locale } from "@/server/packages/locale/common"
import type { Profile, ProfileFormValues } from "../profile.types"
import { EMPTY_FORM, toFormValues } from "../profile.utils"

/** Profile form validated with the shared schema (same one the server uses). */
export function useProfileForm(
  profile: Profile | undefined,
  locale: Locale,
  onSave: (input: ZodValidationUpdateProfile) => Promise<Profile>
) {
  const schema = useMemo(() => getSettingsProfileValidation(locale).zodValidationUpdateProfile, [locale])

  const form = useForm<ProfileFormValues, unknown, ZodValidationUpdateProfile>({
    resolver: zodResolver(schema),
    defaultValues: profile ? toFormValues(profile) : EMPTY_FORM,
  })

  // Load (and reload after a save) the server values into the form.
  useEffect(() => {
    if (profile) form.reset(toFormValues(profile))
  }, [profile, form])

  const submit = form.handleSubmit(async (values) => {
    try {
      const saved = await onSave(values)
      form.reset(toFormValues(saved))
    } catch {
      // The error toast is already shown; keep the user's input.
    }
  })

  return { form, submit, reset: () => profile && form.reset(toFormValues(profile)) }
}
