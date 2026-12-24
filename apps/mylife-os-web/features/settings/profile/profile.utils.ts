import type { Locale } from "@workspace/shared/locale/common"
import type { Profile, ProfileFormValues } from "./profile.types"
import { createDateFormat } from "@/lib/i18n/intl-format"

const intlLocale = (locale: Locale) => (locale === "lo" ? "lo-LA" : "en-US")

export const formatLongDate = (iso: string, locale: Locale) =>
  createDateFormat(intlLocale(locale), { dateStyle: "long" }).format(new Date(iso))

export const formatDateTime = (iso: string, locale: Locale) =>
  createDateFormat(intlLocale(locale), { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso))

/** Initials for the avatar (first letter of first and last name). */
export const initialsOf = (profile: Pick<Profile, "firstName" | "lastName">) =>
  `${profile.firstName.trim().charAt(0)}${profile.lastName.trim().charAt(0)}`.toUpperCase() || "?"

const text = (value: string | null) => value ?? ""

/** Server profile -> form values. */
export const toFormValues = (profile: Profile): ProfileFormValues => ({
  firstName: profile.firstName,
  lastName: profile.lastName,
  englishFirstName: text(profile.englishFirstName),
  englishLastName: text(profile.englishLastName),
  nationality: text(profile.nationality),
  ethnicGroup: text(profile.ethnicGroup),
  religion: text(profile.religion),
  countryName: text(profile.countryName),
  provinceName: text(profile.provinceName),
  districtName: text(profile.districtName),
  villageName: text(profile.villageName),
  dateOfBirth: text(profile.dateOfBirth),
  gender: (profile.gender as ProfileFormValues["gender"]) ?? null,
  bio: text(profile.bio),
})

export const EMPTY_FORM: ProfileFormValues = {
  firstName: "",
  lastName: "",
  englishFirstName: "",
  englishLastName: "",
  nationality: "",
  ethnicGroup: "",
  religion: "",
  countryName: "",
  provinceName: "",
  districtName: "",
  villageName: "",
  dateOfBirth: "",
  gender: null,
  bio: "",
}
