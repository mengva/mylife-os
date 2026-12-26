import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for admin user management, en + lo + th + zh.

const en = {
    tooLong: "{label} is too long",
    invalidOption: "Select a valid {label}",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    tooLong: "{label} ຍາວເກີນໄປ",
    invalidOption: "ກະລຸນາເລືອກ {label} ໃຫ້ຖືກຕ້ອງ",
};

const th: Record<ValidationMessageKey, string> = {
    tooLong: "{label}ยาวเกินไป",
    invalidOption: "กรุณาเลือก{label}ให้ถูกต้อง",
};

const zh: Record<ValidationMessageKey, string> = {
    tooLong: "{label}过长",
    invalidOption: "请选择有效的{label}",
};

const enLabels = {
    search: "Search",
    role: "Role",
    status: "Status",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    search: "ຄຳຄົ້ນຫາ",
    role: "ບົດບາດ",
    status: "ສະຖານະ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    search: "คำค้นหา",
    role: "บทบาท",
    status: "สถานะ",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    search: "搜索内容",
    role: "角色",
    status: "状态",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
