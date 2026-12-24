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

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
