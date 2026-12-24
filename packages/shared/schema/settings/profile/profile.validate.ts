import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getProfileFieldValidation } from "./profile.variables";

export const getSettingsProfileValidation = (locale?: Locale) => {
    const v = getProfileFieldValidation(locale);
    const { zodValidationMediaAssetId } = getUuidValidation(locale);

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
        /** An image uploaded for PROFILE_AVATAR (media.createImageUpload), or null to remove the avatar. */
        zodValidationSetAvatar: z.object({
            assetId: zodValidationMediaAssetId.nullable(),
        }),
    };
};

const defaults = getSettingsProfileValidation("en");

export const zodValidationUpdateProfile = defaults.zodValidationUpdateProfile;

export type ZodValidationUpdateProfileInput = z.input<typeof zodValidationUpdateProfile>;
export type ZodValidationUpdateProfile = z.output<typeof zodValidationUpdateProfile>;

export const zodValidationSetAvatar = defaults.zodValidationSetAvatar;

export type ZodValidationSetAvatar = z.infer<typeof zodValidationSetAvatar>;
