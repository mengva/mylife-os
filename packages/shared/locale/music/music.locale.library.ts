import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the music library feature (en + lo + th + zh).

const en = {
    tooLong: "{label} is too long",
    invalidOption: "Choose a valid {label}",
    mustBeNumber: "{label} must be a number",
    mustBeInteger: "{label} must be a whole number",
    outOfRange: "{label} must be between {min} and {max}",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    tooLong: "{label} ຍາວເກີນໄປ",
    invalidOption: "ກະລຸນາເລືອກ {label} ທີ່ຖືກຕ້ອງ",
    mustBeNumber: "{label} ຕ້ອງເປັນຕົວເລກ",
    mustBeInteger: "{label} ຕ້ອງເປັນຈຳນວນເຕັມ",
    outOfRange: "{label} ຕ້ອງຢູ່ລະຫວ່າງ {min} ຫາ {max}",
};

const th: Record<ValidationMessageKey, string> = {
    tooLong: "{label}ยาวเกินไป",
    invalidOption: "กรุณาเลือก{label}ให้ถูกต้อง",
    mustBeNumber: "{label}ต้องเป็นตัวเลข",
    mustBeInteger: "{label}ต้องเป็นจำนวนเต็ม",
    outOfRange: "{label}ต้องอยู่ระหว่าง {min} ถึง {max}",
};

const zh: Record<ValidationMessageKey, string> = {
    tooLong: "{label}过长",
    invalidOption: "请选择有效的{label}",
    mustBeNumber: "{label}必须是数字",
    mustBeInteger: "{label}必须是整数",
    outOfRange: "{label}必须在 {min} 到 {max} 之间",
};

const enLabels = {
    search: "Search",
    audioKind: "Audio type",
    sort: "Sort order",
    page: "Page",
    limit: "Page size",
    listeningSource: "Listening source",
    listeningStatus: "Listening status",
    position: "Playback position",
    listenedSeconds: "Listening time",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    search: "ຄຳຄົ້ນຫາ",
    audioKind: "ປະເພດສຽງ",
    sort: "ການຈັດລຽງ",
    page: "ໜ້າ",
    limit: "ຈຳນວນຕໍ່ໜ້າ",
    listeningSource: "ແຫຼ່ງທີ່ຟັງ",
    listeningStatus: "ສະຖານະການຟັງ",
    position: "ຕຳແໜ່ງທີ່ຫຼິ້ນ",
    listenedSeconds: "ເວລາທີ່ຟັງ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    search: "คำค้นหา",
    audioKind: "ประเภทเสียง",
    sort: "การจัดเรียง",
    page: "หน้า",
    limit: "จำนวนต่อหน้า",
    listeningSource: "แหล่งที่ฟัง",
    listeningStatus: "สถานะการฟัง",
    position: "ตำแหน่งที่เล่น",
    listenedSeconds: "เวลาที่ฟัง",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    search: "搜索内容",
    audioKind: "音频类型",
    sort: "排序方式",
    page: "页码",
    limit: "每页数量",
    listeningSource: "收听来源",
    listeningStatus: "收听状态",
    position: "播放位置",
    listenedSeconds: "收听时长",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
