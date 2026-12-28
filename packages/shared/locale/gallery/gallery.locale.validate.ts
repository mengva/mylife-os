import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the gallery (en + lo + th + zh).

const en = {
    tooLong: "{label} must be at most {max} characters",
    invalidDateTime: "{label} is not a valid date and time",
    inFuture: "{label} cannot be in the future",
    nothingToChange: "There is nothing to change",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidDateTime: "{label} ບໍ່ແມ່ນວັນທີ ແລະ ເວລາທີ່ຖືກຕ້ອງ",
    inFuture: "{label} ຕ້ອງບໍ່ແມ່ນອະນາຄົດ",
    nothingToChange: "ບໍ່ມີຫຍັງຕ້ອງປ່ຽນ",
};

const th: Record<ValidationMessageKey, string> = {
    tooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
    invalidDateTime: "{label}ไม่ใช่วันที่และเวลาที่ถูกต้อง",
    inFuture: "{label}ต้องไม่เป็นอนาคต",
    nothingToChange: "ไม่มีอะไรต้องเปลี่ยน",
};

const zh: Record<ValidationMessageKey, string> = {
    tooLong: "{label}不能超过 {max} 个字符",
    invalidDateTime: "{label}不是有效的日期和时间",
    inFuture: "{label}不能是将来的时间",
    nothingToChange: "没有需要更改的内容",
};

const enLabels = {
    caption: "Caption",
    takenAt: "Date taken",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    caption: "ຄຳບັນຍາຍ",
    takenAt: "ວັນທີຖ່າຍ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    caption: "คำบรรยาย",
    takenAt: "วันที่ถ่าย",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    caption: "说明",
    takenAt: "拍摄日期",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
