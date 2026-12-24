import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the personal-growth module (goals, habits, learning), en + lo.

const en = {
    required: "{label} is required",
    tooLong: "{label} is too long",
    mustBeNumber: "{label} must be a number",
    mustBeInteger: "{label} must be a whole number",
    outOfRange: "{label} must be between {min} and {max}",
    invalidOption: "Select a valid {label}",
    invalidDateFormat: "Enter a valid date in YYYY-MM-DD format",
    dateInFuture: "Date cannot be in the future",
    dateRangeInvalid: "The start date must be on or before the target date",
    invalidUrl: "Enter a full link that starts with http:// or https://",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooLong: "{label} ຍາວເກີນໄປ",
    mustBeNumber: "{label} ຕ້ອງເປັນຕົວເລກ",
    mustBeInteger: "{label} ຕ້ອງເປັນຈຳນວນເຕັມ",
    outOfRange: "{label} ຕ້ອງຢູ່ລະຫວ່າງ {min} ແລະ {max}",
    invalidOption: "ກະລຸນາເລືອກ {label} ໃຫ້ຖືກຕ້ອງ",
    invalidDateFormat: "ກະລຸນາໃສ່ວັນທີໃຫ້ຖືກຕ້ອງ ຮູບແບບ YYYY-MM-DD",
    dateInFuture: "ວັນທີຕ້ອງບໍ່ແມ່ນວັນທີໃນອະນາຄົດ",
    dateRangeInvalid: "ວັນທີເລີ່ມຕ້ອງບໍ່ຫຼັງວັນທີເປົ້າໝາຍ",
    invalidUrl: "ກະລຸນາໃສ່ລິ້ງເຕັມທີ່ເລີ່ມດ້ວຍ http:// ຫຼື https://",
};

const enLabels = {
    // shared
    search: "Search",
    today: "Today's date",
    description: "Description",
    // goals
    goalTitle: "Goal title",
    goalStatus: "Goal status",
    startDate: "Start date",
    targetDate: "Target date",
    progress: "Progress",
    progressNote: "Progress note",
    // habits
    habitName: "Habit name",
    habitFrequency: "Frequency",
    habitTarget: "Times per week",
    habitIcon: "Icon",
    habitDate: "Habit date",
    habitDone: "Done",
    habitActive: "Active",
    // learning
    learningTitle: "What you learned",
    learningTopic: "Topic",
    learningMinutes: "Duration (minutes)",
    learningDate: "Date",
    learningUrl: "Resource link",
    learningNotes: "Notes",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    search: "ຄຳຄົ້ນຫາ",
    today: "ວັນທີມື້ນີ້",
    description: "ລາຍລະອຽດ",
    goalTitle: "ຊື່ເປົ້າໝາຍ",
    goalStatus: "ສະຖານະເປົ້າໝາຍ",
    startDate: "ວັນເລີ່ມ",
    targetDate: "ວັນເປົ້າໝາຍ",
    progress: "ຄວາມຄືບໜ້າ",
    progressNote: "ບັນທຶກຄວາມຄືບໜ້າ",
    habitName: "ຊື່ນິໄສ",
    habitFrequency: "ຄວາມຖີ່",
    habitTarget: "ຈຳນວນຄັ້ງຕໍ່ອາທິດ",
    habitIcon: "ໄອຄອນ",
    habitDate: "ວັນທີຂອງນິໄສ",
    habitDone: "ເຮັດແລ້ວ",
    habitActive: "ໃຊ້ງານ",
    learningTitle: "ສິ່ງທີ່ຮຽນ",
    learningTopic: "ໝວດ",
    learningMinutes: "ໄລຍະເວລາ (ນາທີ)",
    learningDate: "ວັນທີ",
    learningUrl: "ລິ້ງແຫຼ່ງຮຽນ",
    learningNotes: "ໝາຍເຫດ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
