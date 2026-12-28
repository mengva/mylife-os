import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the audio upload feature (file rules reuse the media text) (en + lo + th + zh).

const en = {
    tooLong: "{label} must be at most {max} characters",
    versionNeedsSong: "Choose the song this version belongs to",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    versionNeedsSong: "ກະລຸນາເລືອກເພງຂອງເວີຊັນນີ້",
};

const th: Record<ValidationMessageKey, string> = {
    tooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
    versionNeedsSong: "กรุณาเลือกเพลงของเวอร์ชันนี้",
};

const zh: Record<ValidationMessageKey, string> = {
    tooLong: "{label}不能超过 {max} 个字符",
    versionNeedsSong: "请选择该版本所属的歌曲",
};

const enLabels = {
    audioTitle: "Title",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    audioTitle: "ຊື່",
};

const thLabels: Record<ValidationLabelKey, string> = {
    audioTitle: "หัวข้อ",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    audioTitle: "标题",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
