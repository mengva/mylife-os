import type { Locale } from "../../../locale/common/common.locale.type";
import { getCommonValidation } from "../../auth/auth.variables";
import { SETTINGS_TEXT_MAX_LENGTH } from "../settings.constants";
import { getSettingsFields } from "../settings.variables";
import { PROFILE_BIO_MAX_LENGTH, PROFILE_GENDERS } from "./profile.constants";

// ==========================================
// Build profile field schemas for a locale
// ==========================================

const buildProfileValidation = (locale: Locale) => {
    const f = getSettingsFields(locale);
    const { zodValidationFirstName, zodValidationLastName } = getCommonValidation(locale);
    const optional = (key: Parameters<typeof f.lbl>[0]) => f.optionalText(f.lbl(key), SETTINGS_TEXT_MAX_LENGTH);

    return {
        // First and last name reuse the auth name rules (required, trimmed, sanitized).
        zodValidationProfileFirstName: zodValidationFirstName,
        zodValidationProfileLastName: zodValidationLastName,
        zodValidationProfileEnglishFirstName: optional("englishFirstName"),
        zodValidationProfileEnglishLastName: optional("englishLastName"),
        zodValidationProfileNationality: optional("nationality"),
        zodValidationProfileEthnicGroup: optional("ethnicGroup"),
        zodValidationProfileReligion: optional("religion"),
        zodValidationProfileCountry: optional("country"),
        zodValidationProfileProvince: optional("province"),
        zodValidationProfileDistrict: optional("district"),
        zodValidationProfileVillage: optional("village"),
        zodValidationProfileDateOfBirth: f.optionalPastDate(),
        zodValidationProfileGender: f.enumOf(PROFILE_GENDERS, f.lbl("gender")).nullish(),
        zodValidationProfileBio: f.optionalText(f.lbl("bio"), PROFILE_BIO_MAX_LENGTH),
    };
};

export type ProfileFieldValidation = ReturnType<typeof buildProfileValidation>;

const profileValidationCache = new Map<Locale, ProfileFieldValidation>();

/** Returns the profile field schemas for a locale. Built once per locale, then cached. */
export const getProfileFieldValidation = (locale?: Locale): ProfileFieldValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = profileValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildProfileValidation(resolved);
        profileValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// Backward-compatible exports (English)
const defaultSchemas = getProfileFieldValidation("en");

export const zodValidationProfileGender = defaultSchemas.zodValidationProfileGender;
export const zodValidationProfileBio = defaultSchemas.zodValidationProfileBio;
