import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for media uploads (en + lo).

const en = {
    required: "{label} is required",
    invalidOption: "Choose a valid {label}",
    tooLong: "{label} must be at most {max} characters",
    fileNameInvalid: "{label} cannot contain folders or special characters",
    fileEmpty: "The file is empty",
    fileTooLarge: "The file must be at most {max} MB",
    imageTypeInvalid: "Only {types} images can be uploaded",
    audioTypeInvalid: "Only {types} audio files can be uploaded",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    invalidOption: "ກະລຸນາເລືອກ {label} ທີ່ຖືກຕ້ອງ",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    fileNameInvalid: "{label} ຕ້ອງບໍ່ມີໂຟນເດີ ຫຼື ຕົວອັກສອນພິເສດ",
    fileEmpty: "ໄຟລ໌ບໍ່ມີຂໍ້ມູນ",
    fileTooLarge: "ໄຟລ໌ຕ້ອງບໍ່ເກີນ {max} MB",
    imageTypeInvalid: "ອັບໂຫຼດໄດ້ສະເພາະຮູບ {types}",
    audioTypeInvalid: "ອັບໂຫຼດໄດ້ສະເພາະໄຟລ໌ສຽງ {types}",
};

const enLabels = {
    purpose: "Upload purpose",
    fileName: "File name",
    mimeType: "File type",
    fileSize: "File size",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    purpose: "ຈຸດປະສົງການອັບໂຫຼດ",
    fileName: "ຊື່ໄຟລ໌",
    mimeType: "ປະເພດໄຟລ໌",
    fileSize: "ຂະໜາດໄຟລ໌",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
