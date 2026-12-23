import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the dashboard module (en + lo).

const en = {
    required: "{label} is required",
    invalidDateFormat: "Enter a valid date in YYYY/MM/DD format",
    dateRangeInvalid: "The start date must be on or before the end date",
    rangeTooLong: "The period can be at most {max} days",
    invalidTimezone: "{label} must be a whole number between {min} and {max}",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    invalidDateFormat: "ກະລຸນາໃສ່ວັນທີໃຫ້ຖືກຕ້ອງ ຮູບແບບ YYYY/MM/DD",
    dateRangeInvalid: "ວັນທີເລີ່ມຕ້ອງບໍ່ຫຼັງວັນທີສິ້ນສຸດ",
    rangeTooLong: "ໄລຍະເວລາຕ້ອງບໍ່ເກີນ {max} ມື້",
    invalidTimezone: "{label} ຕ້ອງເປັນຈຳນວນເຕັມລະຫວ່າງ {min} ແລະ {max}",
};

const enLabels = {
    startDate: "Start date",
    endDate: "End date",
    timezoneOffset: "Timezone offset",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    startDate: "ວັນທີເລີ່ມ",
    endDate: "ວັນທີສິ້ນສຸດ",
    timezoneOffset: "ເຂດເວລາ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
