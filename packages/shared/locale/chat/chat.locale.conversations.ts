import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the chat conversations feature (messages, read state, typing).

const en = {
    required: "{label} is required",
    tooLong: "{label} must be at most {max} characters",
    invalidFormat: "Invalid {label} format",
    outOfRange: "{label} must be between {min} and {max}",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidFormat: "ຮູບແບບ {label} ບໍ່ຖືກຕ້ອງ",
    outOfRange: "{label} ຕ້ອງຢູ່ລະຫວ່າງ {min} ຫາ {max}",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    tooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
    invalidFormat: "รูปแบบ{label}ไม่ถูกต้อง",
    outOfRange: "{label}ต้องอยู่ระหว่าง {min} ถึง {max}",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    tooLong: "{label}不能超过 {max} 个字符",
    invalidFormat: "{label}格式不正确",
    outOfRange: "{label}必须在 {min} 到 {max} 之间",
};

const enLabels = {
    messageContent: "Message",
    clientMessageId: "Client message ID",
    pageSize: "Page size",
    isTyping: "Typing state",
    reaction: "Reaction",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    messageContent: "ຂໍ້ຄວາມ",
    clientMessageId: "ID ຂໍ້ຄວາມຂອງເຄື່ອງ",
    pageSize: "ຈຳນວນຕໍ່ໜ້າ",
    isTyping: "ສະຖານະກຳລັງພິມ",
    reaction: "ການສະແດງຄວາມຮູ້ສຶກ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    messageContent: "ข้อความ",
    clientMessageId: "รหัสข้อความของเครื่อง",
    pageSize: "จำนวนต่อหน้า",
    isTyping: "สถานะกำลังพิมพ์",
    reaction: "การแสดงความรู้สึก",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    messageContent: "消息",
    clientMessageId: "客户端消息 ID",
    pageSize: "每页数量",
    isTyping: "输入状态",
    reaction: "表情回应",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
