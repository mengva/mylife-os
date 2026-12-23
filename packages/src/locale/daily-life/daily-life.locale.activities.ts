import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

const en = {
    // generic
    required: "{label} is required",
    minLength: "{label} must be at least {min} characters",
    tooLong: "{label} must be at most {max} characters",
    invalidId: "Invalid ID",
    // activity
    activityRequired: "{label} is required",
    activityNameTooLong: "{label} must be at most {max} characters",
    activityDescriptionTooLong: "{label} must be at most {max} characters",
    invalidDateFormat: "Enter a valid date in YYYY-MM-DD format",
    dateInFuture: "Date cannot be in the future",
    invalidDateTime: "Enter a valid date and time",
    invalidTime: "Enter a valid time in HH:mm format",
    endBeforeStart: "{label} must be after the start time",
    invalidColor: "Choose a colour from the list",
    rangeInvalid: "The end of the date range must be after its start",
    rangeTooLong: "The date range can be at most {max} days",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    minLength: "{label} ຕ້ອງມີຢ່າງໜ້ອຍ {min} ຕົວອັກສອນ",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidId: "ID ບໍ່ຖືກຕ້ອງ",
    activityRequired: "ກະລຸນາລະບຸ {label}",
    activityNameTooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    activityDescriptionTooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidDateFormat: "ກະລຸນາໃສ່ວັນທີໃຫ້ຖືກຕ້ອງ ຮູບແບບ YYYY-MM-DD",
    dateInFuture: "ວັນທີຕ້ອງບໍ່ແມ່ນວັນທີໃນອະນາຄົດ",
    invalidDateTime: "ກະລຸນາໃສ່ວັນທີ ແລະ ເວລາໃຫ້ຖືກຕ້ອງ",
    invalidTime: "ກະລຸນາໃສ່ເວລາໃຫ້ຖືກຕ້ອງ ຮູບແບບ HH:mm",
    endBeforeStart: "{label} ຕ້ອງຢູ່ຫຼັງເວລາເລີ່ມ",
    invalidColor: "ກະລຸນາເລືອກສີຈາກລາຍການ",
    rangeInvalid: "ວັນທີສິ້ນສຸດຂອງຊ່ວງເວລາຕ້ອງຢູ່ຫຼັງວັນທີເລີ່ມ",
    rangeTooLong: "ຊ່ວງເວລາຍາວໄດ້ສູງສຸດ {max} ມື້",
};

const enLabels = {
    input: "Input",
    date: "Date",
    activityName: "Activity name",
    activityDescription: "Activity description",
    activityCategory: "Activity category",
    tag: "Tag",
    activityTitle: "Title",
    location: "Location",
    startAt: "Start",
    endAt: "End",
    startTime: "Start time",
    endTime: "End time",
    categoryName: "Category name",
    categoryColor: "Category colour",
    from: "From",
    to: "To",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    input: "ຂໍ້ມູນ",
    date: "ວັນທີ",
    activityName: "ຊື່ກິດຈະກຳ",
    activityDescription: "ລາຍລະອຽດກິດຈະກຳ",
    activityCategory: "ໝວດໝູ່ກິດຈະກຳ",
    tag: "ແທັກ",
    activityTitle: "ຫົວຂໍ້",
    location: "ສະຖານທີ່",
    startAt: "ເວລາເລີ່ມ",
    endAt: "ເວລາສິ້ນສຸດ",
    startTime: "ເວລາເລີ່ມ",
    endTime: "ເວລາສິ້ນສຸດ",
    categoryName: "ຊື່ໝວດໝູ່",
    categoryColor: "ສີໝວດໝູ່",
    from: "ຈາກ",
    to: "ຫາ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });