import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the settings module (profile, preferences, activity history, backup), en + lo.

const en = {
    required: "{label} is required",
    tooLong: "{label} is too long",
    invalidOption: "Select a valid {label}",
    invalidDateFormat: "Enter a valid date in YYYY-MM-DD format",
    dateInFuture: "Date cannot be in the future",
    invalidDateTime: "Enter a valid {label}",
    dateRangeInvalid: "The start date must be on or before the end date",
    selectAtLeastOne: "Select at least one {label}",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooLong: "{label} ຍາວເກີນໄປ",
    invalidOption: "ກະລຸນາເລືອກ {label} ໃຫ້ຖືກຕ້ອງ",
    invalidDateFormat: "ກະລຸນາໃສ່ວັນທີໃຫ້ຖືກຕ້ອງ ຮູບແບບ YYYY-MM-DD",
    dateInFuture: "ວັນທີຕ້ອງບໍ່ແມ່ນວັນທີໃນອະນາຄົດ",
    invalidDateTime: "ກະລຸນາໃສ່ {label} ໃຫ້ຖືກຕ້ອງ",
    dateRangeInvalid: "ວັນທີເລີ່ມຕ້ອງບໍ່ຫຼັງວັນທີສິ້ນສຸດ",
    selectAtLeastOne: "ກະລຸນາເລືອກ {label} ຢ່າງໜ້ອຍໜຶ່ງລາຍການ",
};

const enLabels = {
    // profile
    englishFirstName: "English first name",
    englishLastName: "English last name",
    nationality: "Nationality",
    ethnicGroup: "Ethnic group",
    religion: "Religion",
    country: "Country",
    province: "Province",
    district: "District",
    village: "Village",
    dateOfBirth: "Date of birth",
    gender: "Gender",
    bio: "Bio",
    // preferences
    currency: "Currency",
    language: "Language",
    timezone: "Time zone",
    dateFormat: "Date format",
    theme: "Theme",
    weekStartsOn: "First day of the week",
    // activity history
    search: "Search",
    action: "Action",
    entity: "Entity",
    fromDate: "From date",
    toDate: "To date",
    // backup
    backupSection: "data section",
    // trash
    trashEntity: "item type",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    englishFirstName: "ຊື່ (ພາສາອັງກິດ)",
    englishLastName: "ນາມສະກຸນ (ພາສາອັງກິດ)",
    nationality: "ສັນຊາດ",
    ethnicGroup: "ຊົນເຜົ່າ",
    religion: "ສາສະໜາ",
    country: "ປະເທດ",
    province: "ແຂວງ",
    district: "ເມືອງ",
    village: "ບ້ານ",
    dateOfBirth: "ວັນເດືອນປີເກີດ",
    gender: "ເພດ",
    bio: "ກ່ຽວກັບຂ້ອຍ",
    currency: "ສະກຸນເງິນ",
    language: "ພາສາ",
    timezone: "ເຂດເວລາ",
    dateFormat: "ຮູບແບບວັນທີ",
    theme: "ຮູບແບບສີ",
    weekStartsOn: "ມື້ທຳອິດຂອງອາທິດ",
    search: "ຄຳຄົ້ນຫາ",
    action: "ການກະທຳ",
    entity: "ປະເພດຂໍ້ມູນ",
    fromDate: "ວັນທີເລີ່ມ",
    toDate: "ວັນທີສິ້ນສຸດ",
    backupSection: "ໝວດຂໍ້ມູນ",
    trashEntity: "ປະເພດລາຍການ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
