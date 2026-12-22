import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getProfileFieldValidation } from "./profile.variables";

export const getSettingsProfileValidation = (locale?: Locale) => {
    const v = getProfileFieldValidation(locale);

    return {
        /** Email and phone are not editable here: changing them needs OTP verification. */
        zodValidationUpdateProfile: z.object({
            firstName: v.zodValidationProfileFirstName,
            lastName: v.zodValidationProfileLastName,
            englishFirstName: v.zodValidationProfileEnglishFirstName,
            englishLastName: v.zodValidationProfileEnglishLastName,
            nationality: v.zodValidationProfileNationality,
            ethnicGroup: v.zodValidationProfileEthnicGroup,
            religion: v.zodValidationProfileReligion,
            countryName: v.zodValidationProfileCountry,
            provinceName: v.zodValidationProfileProvince,
            districtName: v.zodValidationProfileDistrict,
            villageName: v.zodValidationProfileVillage,
            dateOfBirth: v.zodValidationProfileDateOfBirth,
            gender: v.zodValidationProfileGender,
            bio: v.zodValidationProfileBio,
        }),
    };
};

const defaults = getSettingsProfileValidation("en");

export const zodValidationUpdateProfile = defaults.zodValidationUpdateProfile;

export type ZodValidationUpdateProfileInput = z.input<typeof zodValidationUpdateProfile>;
export type ZodValidationUpdateProfile = z.output<typeof zodValidationUpdateProfile>;
