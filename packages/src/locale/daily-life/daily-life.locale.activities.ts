import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

const en = {
    // generic
    required: "{label} is required",
    minLength: "{label} must be at least {min} characters",
    tooLong: "{label} is too long",
    invalidId: "Invalid ID",
    // activity
    activityRequired: "{label} is required",
    activityNameTooLong: "{label} is too long",
    activityDescriptionTooLong: "{label} is too long",
    invalidDateFormat: "Enter a valid date in YYYY-MM-DD format",
    dateInFuture: "Date cannot be in the future",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    minLength: "{label} ຕ້ອງມີຢ່າງໜ້ອຍ {min} ຕົວອັກສອນ",
    tooLong: "{label} ຍາວເກີນໄປ",
    invalidId: "ID ບໍ່ຖືກຕ້ອງ",
    activityRequired: "ກະລຸນາລະບຸ {label}",
    activityNameTooLong: "{label} ຍາວເກີນໄປ",
    activityDescriptionTooLong: "{label} ຍາວເກີນໄປ",
    invalidDateFormat: "ກະລຸນາໃສ່ວັນທີໃຫ້ຖືກຕ້ອງ ຮູບແບບ YYYY-MM-DD",
    dateInFuture: "ວັນທີຕ້ອງບໍ່ແມ່ນວັນທີໃນອະນາຄົດ",
};

const enLabels = {
    input: "Input",
    date: "Date",
    activityName: "Activity name",
    activityDescription: "Activity description",
    activityCategory: "Activity category",
    tag: "Tag",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    input: "ຂໍ້ມູນ",
    date: "ວັນທີ",
    activityName: "ຊື່ກິດຈະກຳ",
    activityDescription: "ລາຍລະອຽດກິດຈະກຳ",
    activityCategory: "ໝວດໝູ່ກິດຈະກຳ",
    tag: "ແທັກ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });