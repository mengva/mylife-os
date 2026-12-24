import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the chat friends feature (search, friend requests, blocking).

const en = {
    required: "{label} is required",
    tooShort: "{label} must be at least {min} characters",
    tooLong: "{label} must be at most {max} characters",
    invalidOption: "Invalid {label}",
    tooMany: "Too many {label} (max {max})",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooShort: "{label} ຕ້ອງມີຢ່າງໜ້ອຍ {min} ຕົວອັກສອນ",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidOption: "{label} ບໍ່ຖືກຕ້ອງ",
    tooMany: "{label} ຫຼາຍເກີນໄປ (ສູງສຸດ {max})",
};

const enLabels = {
    searchQuery: "Email or phone number",
    requestAction: "Request action",
    friendships: "Friend requests",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    searchQuery: "ອີເມວ ຫຼື ເບີໂທລະສັບ",
    requestAction: "ການຕອບຄຳຂໍ",
    friendships: "ຄຳຂໍເປັນໝູ່",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
