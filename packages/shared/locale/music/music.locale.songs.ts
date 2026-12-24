import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the songwriting feature (en + lo).

const en = {
    required: "{label} is required",
    tooLong: "{label} must be at most {max} characters",
    mustBeNumber: "{label} must be a number",
    mustBeInteger: "{label} must be a whole number",
    outOfRange: "{label} must be between {min} and {max}",
    importEmpty: "Add at least one song to import",
    importTooMany: "Import at most {max} songs at a time",
    nothingToUpdate: "Change at least one field",
    tooManyStyles: "Add at most {max} styles",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    mustBeNumber: "{label} ຕ້ອງເປັນຕົວເລກ",
    mustBeInteger: "{label} ຕ້ອງເປັນຈຳນວນເຕັມ",
    outOfRange: "{label} ຕ້ອງຢູ່ລະຫວ່າງ {min} ຫາ {max}",
    importEmpty: "ກະລຸນາເພີ່ມຢ່າງໜ້ອຍໜຶ່ງເພງເພື່ອນຳເຂົ້າ",
    importTooMany: "ນຳເຂົ້າໄດ້ບໍ່ເກີນ {max} ເພງຕໍ່ຄັ້ງ",
    nothingToUpdate: "ກະລຸນາປ່ຽນຢ່າງໜ້ອຍໜຶ່ງຊ່ອງ",
    tooManyStyles: "ເພີ່ມສະໄຕລ໌ໄດ້ບໍ່ເກີນ {max} ອັນ",
};

const enLabels = {
    songTitle: "Song name",
    songStyle: "Song style",
    lyrics: "Lyrics",
    search: "Search",
    page: "Page",
    limit: "Page size",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    songTitle: "ຊື່ເພງ",
    songStyle: "ສະໄຕລ໌ເພງ",
    lyrics: "ເນື້ອເພງ",
    search: "ຄຳຄົ້ນຫາ",
    page: "ໜ້າ",
    limit: "ຈຳນວນຕໍ່ໜ້າ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
