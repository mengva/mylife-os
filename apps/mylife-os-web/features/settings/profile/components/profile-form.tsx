"use client"

import type { ReactNode } from "react"
import { Controller } from "react-hook-form"
import { Check, RotateCcw } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { Textarea } from "@workspace/ui/components/textarea"
import type { Locale } from "@workspace/shared/locale/common"
import type { ZodValidationUpdateProfile } from "@workspace/shared/schema/settings"
import { todayDateOnly } from "@/lib/dates/dates"
import { useProfileForm } from "../hooks/use-profile-form"
import { GENDERS, NS } from "../profile.constants"
import type { Profile, ProfileFormValues } from "../profile.types"
import { ProfileField } from "./profile-field"

/** Fields the shared profile schema rejects when empty: their labels get a "*". */
const REQUIRED_FIELDS: ReadonlySet<keyof ProfileFormValues> = new Set(["firstName", "lastName"])

const NO_GENDER = "none"

function FormSection({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4 border-t border-border pt-5 first:border-t-0 first:pt-0">
      <div>
        <legend className="font-semibold">{title}</legend>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  )
}

interface Props {
  profile: Profile
  locale: Locale
  saving: boolean
  onSave: (input: ZodValidationUpdateProfile) => Promise<Profile>
}

export function ProfileForm({ profile, locale, saving, onSave }: Props) {
  const { t } = useT(NS)
  const { form, submit, reset } = useProfileForm(profile, locale, onSave)
  const {
    register,
    control,
    formState: { errors, isDirty },
  } = form

  /** Text input wired to the form with its error message. */
  const textField = (name: Exclude<keyof ProfileFormValues, "gender">, label: string, props?: { type?: string; max?: string }) => (
    <ProfileField id={`profile-${name}`} label={label} error={errors[name]?.message} required={REQUIRED_FIELDS.has(name)}>
      <Input
        id={`profile-${name}`}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `profile-${name}-error` : undefined}
        {...props}
        {...register(name)}
      />
    </ProfileField>
  )

  const genderItems = [
    { value: NO_GENDER, label: t("form.genderNone") },
    ...GENDERS.map((value) => ({ value, label: t(`gender.${value}`) })),
  ]

  return (
    <form
      onSubmit={submit}
      noValidate
      className="space-y-6 rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-6"
    >
      <FormSection title={t("sections.personal")} hint={t("sections.personalHint")}>
        {textField("firstName", t("form.firstName"))}
        {textField("lastName", t("form.lastName"))}
        {textField("englishFirstName", t("form.englishFirstName"))}
        {textField("englishLastName", t("form.englishLastName"))}
        {textField("dateOfBirth", t("form.dateOfBirth"), { type: "date", max: todayDateOnly() })}
        <ProfileField id="profile-gender" label={t("form.gender")} error={errors.gender?.message}>
          <Controller
            control={control}
            name="gender"
            render={({ field }) => (
              <Select
                items={genderItems}
                value={field.value ?? NO_GENDER}
                onValueChange={(value) =>
                  field.onChange(!value || value === NO_GENDER ? null : (value as ProfileFormValues["gender"]))
                }
              >
                <SelectTrigger id="profile-gender" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {genderItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </ProfileField>
        <ProfileField id="profile-bio" label={t("form.bio")} error={errors.bio?.message} className="sm:col-span-2">
          <Textarea
            id="profile-bio"
            rows={3}
            placeholder={t("form.bioPlaceholder")}
            aria-invalid={errors.bio ? true : undefined}
            {...register("bio")}
          />
        </ProfileField>
      </FormSection>

      <FormSection title={t("sections.background")} hint={t("sections.backgroundHint")}>
        {textField("nationality", t("form.nationality"))}
        {textField("ethnicGroup", t("form.ethnicGroup"))}
        {textField("religion", t("form.religion"))}
      </FormSection>

      <FormSection title={t("sections.address")} hint={t("sections.addressHint")}>
        {textField("countryName", t("form.country"))}
        {textField("provinceName", t("form.province"))}
        {textField("districtName", t("form.district"))}
        {textField("villageName", t("form.village"))}
      </FormSection>

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-end">
        {isDirty && <p className="text-sm text-muted-foreground sm:mr-auto">{t("unsaved")}</p>}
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
  )
}
