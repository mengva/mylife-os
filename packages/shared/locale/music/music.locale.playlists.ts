import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the playlists feature (en + lo + th + zh).

const en = {
    required: "{label} is required",
    tooLong: "{label} must be at most {max} characters",
    invalidOption: "Choose a valid {label}",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidOption: "ກະລຸນາເລືອກ {label} ທີ່ຖືກຕ້ອງ",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    tooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
    invalidOption: "กรุณาเลือก{label}ให้ถูกต้อง",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    tooLong: "{label}不能超过 {max} 个字符",
    invalidOption: "请选择有效的{label}",
};

const enLabels = {
    playlistName: "Playlist name",
    playlistDescription: "Description",
    moveDirection: "Direction",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    playlistName: "ຊື່ລາຍການເພງ",
    playlistDescription: "ຄຳອະທິບາຍ",
    moveDirection: "ທິດທາງ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    playlistName: "ชื่อเพลย์ลิสต์",
    playlistDescription: "รายละเอียด",
    moveDirection: "ทิศทาง",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    playlistName: "播放列表名称",
    playlistDescription: "描述",
    moveDirection: "方向",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
