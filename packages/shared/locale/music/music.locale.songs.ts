import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the songwriting feature (en + lo + th + zh).

const en = {
    required: "{label} is required",
    tooLong: "{label} must be at most {max} characters",
    mustBeNumber: "{label} must be a number",
    mustBeInteger: "{label} must be a whole number",
    outOfRange: "{label} must be between {min} and {max}",
    importEmpty: "Add at least one song to import",
    importTooMany: "Import at most {max} songs at a time",
    nothingToUpdate: "Change at least one field",
    tooManyStyles: "Add at most {max} styles",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    mustBeNumber: "{label} ຕ້ອງເປັນຕົວເລກ",
    mustBeInteger: "{label} ຕ້ອງເປັນຈຳນວນເຕັມ",
    outOfRange: "{label} ຕ້ອງຢູ່ລະຫວ່າງ {min} ຫາ {max}",
    importEmpty: "ກະລຸນາເພີ່ມຢ່າງໜ້ອຍໜຶ່ງເພງເພື່ອນຳເຂົ້າ",
    importTooMany: "ນຳເຂົ້າໄດ້ບໍ່ເກີນ {max} ເພງຕໍ່ຄັ້ງ",
    nothingToUpdate: "ກະລຸນາປ່ຽນຢ່າງໜ້ອຍໜຶ່ງຊ່ອງ",
    tooManyStyles: "ເພີ່ມສະໄຕລ໌ໄດ້ບໍ່ເກີນ {max} ອັນ",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    tooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
    mustBeNumber: "{label}ต้องเป็นตัวเลข",
    mustBeInteger: "{label}ต้องเป็นจำนวนเต็ม",
    outOfRange: "{label}ต้องอยู่ระหว่าง {min} ถึง {max}",
    importEmpty: "กรุณาเพิ่มอย่างน้อยหนึ่งเพลงเพื่อนำเข้า",
    importTooMany: "นำเข้าได้ไม่เกิน {max} เพลงต่อครั้ง",
    nothingToUpdate: "กรุณาแก้ไขอย่างน้อยหนึ่งช่อง",
    tooManyStyles: "เพิ่มสไตล์ได้ไม่เกิน {max} รายการ",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    tooLong: "{label}不能超过 {max} 个字符",
    mustBeNumber: "{label}必须是数字",
    mustBeInteger: "{label}必须是整数",
    outOfRange: "{label}必须在 {min} 到 {max} 之间",
    importEmpty: "请至少添加一首歌曲再导入",
    importTooMany: "每次最多导入 {max} 首歌曲",
    nothingToUpdate: "请至少修改一项",
    tooManyStyles: "最多添加 {max} 种风格",
};

const enLabels = {
    songTitle: "Song name",
    songStyle: "Song style",
    lyrics: "Lyrics",
    search: "Search",
    favorite: "Favorite",
    page: "Page",
    limit: "Page size",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    songTitle: "ຊື່ເພງ",
    songStyle: "ສະໄຕລ໌ເພງ",
    lyrics: "ເນື້ອເພງ",
    search: "ຄຳຄົ້ນຫາ",
    favorite: "ເພງທີ່ມັກ",
    page: "ໜ້າ",
    limit: "ຈຳນວນຕໍ່ໜ້າ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    songTitle: "ชื่อเพลง",
    songStyle: "สไตล์เพลง",
    lyrics: "เนื้อเพลง",
    search: "คำค้นหา",
    favorite: "เพลงโปรด",
    page: "หน้า",
    limit: "จำนวนต่อหน้า",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    songTitle: "歌曲名称",
    songStyle: "歌曲风格",
    lyrics: "歌词",
    search: "搜索内容",
    favorite: "收藏",
    page: "页码",
    limit: "每页数量",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
