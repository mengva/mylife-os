import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the playlists feature (en + lo).

const en = {
    required: "{label} is required",
    tooLong: "{label} must be at most {max} characters",
    invalidOption: "Choose a valid {label}",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidOption: "ກະລຸນາເລືອກ {label} ທີ່ຖືກຕ້ອງ",
};

const enLabels = {
    playlistName: "Playlist name",
    playlistDescription: "Description",
    moveDirection: "Direction",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    playlistName: "ຊື່ລາຍການເພງ",
    playlistDescription: "ຄຳອະທິບາຍ",
    moveDirection: "ທິດທາງ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
