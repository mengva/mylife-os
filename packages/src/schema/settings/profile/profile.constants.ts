// Plain values for profile validation (no Zod, no translated text).

/** Stored in `UserProfile.gender` (a free string column); the app only writes these values. */
export const PROFILE_GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export type ProfileGenderValue = (typeof PROFILE_GENDERS)[number];

export const PROFILE_BIO_MAX_LENGTH = 500;
