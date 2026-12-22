import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the music library feature (en + lo).

const en = {
    tooLong: "{label} is too long",
    invalidOption: "Choose a valid {label}",
    mustBeNumber: "{label} must be a number",
    mustBeInteger: "{label} must be a whole number",
    outOfRange: "{label} must be between {min} and {max}",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    tooLong: "{label} ຍາວເກີນໄປ",
    invalidOption: "ກະລຸນາເລືອກ {label} ທີ່ຖືກຕ້ອງ",
    mustBeNumber: "{label} ຕ້ອງເປັນຕົວເລກ",
    mustBeInteger: "{label} ຕ້ອງເປັນຈຳນວນເຕັມ",
    outOfRange: "{label} ຕ້ອງຢູ່ລະຫວ່າງ {min} ຫາ {max}",
};

const enLabels = {
    search: "Search",
    audioKind: "Audio type",
    sort: "Sort order",
    page: "Page",
    limit: "Page size",
    listeningSource: "Listening source",
    listeningStatus: "Listening status",
    position: "Playback position",
    listenedSeconds: "Listening time",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    search: "ຄຳຄົ້ນຫາ",
    audioKind: "ປະເພດສຽງ",
    sort: "ການຈັດລຽງ",
    page: "ໜ້າ",
    limit: "ຈຳນວນຕໍ່ໜ້າ",
    listeningSource: "ແຫຼ່ງທີ່ຟັງ",
    listeningStatus: "ສະຖານະການຟັງ",
    position: "ຕຳແໜ່ງທີ່ຫຼິ້ນ",
    listenedSeconds: "ເວລາທີ່ຟັງ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
