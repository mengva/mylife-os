import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the chat friends feature (search, friend requests, blocking).

const en = {
    required: "{label} is required",
    tooShort: "{label} must be at least {min} characters",
    tooLong: "{label} must be at most {max} characters",
    invalidOption: "Invalid {label}",
    tooMany: "Too many {label} (max {max})",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooShort: "{label} ຕ້ອງມີຢ່າງໜ້ອຍ {min} ຕົວອັກສອນ",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidOption: "{label} ບໍ່ຖືກຕ້ອງ",
    tooMany: "{label} ຫຼາຍເກີນໄປ (ສູງສຸດ {max})",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    tooShort: "{label}ต้องมีอย่างน้อย {min} ตัวอักษร",
    tooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
    invalidOption: "{label}ไม่ถูกต้อง",
    tooMany: "{label}มากเกินไป (สูงสุด {max})",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    tooShort: "{label}至少需要 {min} 个字符",
    tooLong: "{label}不能超过 {max} 个字符",
    invalidOption: "{label}无效",
    tooMany: "{label}过多（最多 {max} 个）",
};

const enLabels = {
    searchQuery: "Email or phone number",
    requestAction: "Request action",
    friendships: "Friend requests",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    searchQuery: "ອີເມວ ຫຼື ເບີໂທລະສັບ",
    requestAction: "ການຕອບຄຳຂໍ",
    friendships: "ຄຳຂໍເປັນໝູ່",
};

const thLabels: Record<ValidationLabelKey, string> = {
    searchQuery: "อีเมลหรือเบอร์โทรศัพท์",
    requestAction: "การตอบคำขอ",
    friendships: "คำขอเป็นเพื่อน",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    searchQuery: "邮箱或电话号码",
    requestAction: "请求操作",
    friendships: "好友请求",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
