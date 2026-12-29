import type { Profile, ProfileDevice, ProfileFormValues } from "./profile.types"

export { formatDateTime, formatMomentDay } from "@/lib/dates/dates"

/** Initials for the avatar (first letter of first and last name). */
export const initialsOf = (profile: Pick<Profile, "firstName" | "lastName">) =>
  `${profile.firstName.trim().charAt(0)}${profile.lastName.trim().charAt(0)}`.toUpperCase() || "?"

/** Only chooses the icon. */
export const isPhone = ({ system }: Pick<ProfileDevice, "system">) => system === "iPhone" || system === "Android"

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
