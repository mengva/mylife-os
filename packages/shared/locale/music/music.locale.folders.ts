import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the song folders feature (en + lo + th + zh).

const en = {
    required: "{label} is required",
    tooLong: "{label} must be at most {max} characters",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    tooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    tooLong: "{label}不能超过 {max} 个字符",
};

const enLabels = {
    folderName: "Folder name",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    folderName: "ຊື່ໂຟນເດີ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    folderName: "ชื่อโฟลเดอร์",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    folderName: "文件夹名称",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
