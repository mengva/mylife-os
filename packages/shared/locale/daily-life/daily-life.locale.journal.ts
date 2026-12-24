import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

const en = {
    // generic
    required: "{label} is required",
    minLength: "{label} must be at least {min} characters",
    tooLong: "{label} must be at most {max} characters",
    invalidId: "Invalid ID",
    // journal
    journalRequired: "{label} is required",
    journalMoodInvalid: "{label} must be a valid mood",
    journalEntryTooLong: "{label} must be at most {max} characters",
    // date
    invalidDateFormat: "Enter a valid date in YYYY-MM-DD format",
    dateInFuture: "Date cannot be in the future",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    minLength: "{label} ຕ້ອງມີຢ່າງໜ້ອຍ {min} ຕົວອັກສອນ",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidId: "ID ບໍ່ຖືກຕ້ອງ",
    journalRequired: "ກະລຸນາລະບຸ {label}",
    journalMoodInvalid: "ກະລຸນາເລືອກ {label} ທີ່ຖືກຕ້ອງ",
    journalEntryTooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidDateFormat: "ກະລຸນາໃສ່ວັນທີໃຫ້ຖືກຕ້ອງ ຮູບແບບ YYYY-MM-DD",
    dateInFuture: "ວັນທີຕ້ອງບໍ່ແມ່ນວັນທີໃນອະນາຄົດ",
};

const enLabels = {
    input: "Input",
    date: "Date",
    journalEntry: "Journal entry",
    mood: "Mood",
    tag: "Tag",
    journalTitle: "Title",
    journalContent: "Your day",
    highlights: "Highlights",
    gratitude: "Gratitude",
    lessons: "Lessons",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    input: "ຂໍ້ມູນ",
    date: "ວັນທີ",
    journalEntry: "ບົດບັນທຶກ",
    mood: "ອາລົມ",
    tag: "ແທັກ",
    journalTitle: "ຫົວຂໍ້",
    journalContent: "ເລື່ອງລາວມື້ນີ້",
    highlights: "ຈຸດເດັ່ນ",
    gratitude: "ຄວາມຂອບໃຈ",
    lessons: "ບົດຮຽນ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });