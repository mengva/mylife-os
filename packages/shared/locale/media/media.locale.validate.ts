import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for media uploads (en + lo + th + zh).

const en = {
    required: "{label} is required",
    invalidOption: "Choose a valid {label}",
    tooLong: "{label} must be at most {max} characters",
    fileNameInvalid: "{label} cannot contain folders or special characters",
    fileEmpty: "The file is empty",
    fileTooLarge: "The file must be at most {max} MB",
    imageTypeInvalid: "Only {types} images can be uploaded",
    audioTypeInvalid: "Only {types} audio files can be uploaded",
    chatTypeInvalid: "Only {images} images and {videos} videos can be sent",
    outOfRange: "{label} must be between {min} and {max}",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    invalidOption: "ກະລຸນາເລືອກ {label} ທີ່ຖືກຕ້ອງ",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    fileNameInvalid: "{label} ຕ້ອງບໍ່ມີໂຟນເດີ ຫຼື ຕົວອັກສອນພິເສດ",
    fileEmpty: "ໄຟລ໌ບໍ່ມີຂໍ້ມູນ",
    fileTooLarge: "ໄຟລ໌ຕ້ອງບໍ່ເກີນ {max} MB",
    imageTypeInvalid: "ອັບໂຫຼດໄດ້ສະເພາະຮູບ {types}",
    audioTypeInvalid: "ອັບໂຫຼດໄດ້ສະເພາະໄຟລ໌ສຽງ {types}",
    chatTypeInvalid: "ສົ່ງໄດ້ສະເພາະຮູບ {images} ແລະ ວິດີໂອ {videos}",
    outOfRange: "{label} ຕ້ອງຢູ່ລະຫວ່າງ {min} ຫາ {max}",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    invalidOption: "กรุณาเลือก{label}ให้ถูกต้อง",
    tooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
    fileNameInvalid: "{label}ต้องไม่มีโฟลเดอร์หรืออักขระพิเศษ",
    fileEmpty: "ไฟล์ไม่มีข้อมูล",
    fileTooLarge: "ไฟล์ต้องไม่เกิน {max} MB",
    imageTypeInvalid: "อัปโหลดได้เฉพาะรูป {types}",
    audioTypeInvalid: "อัปโหลดได้เฉพาะไฟล์เสียง {types}",
    chatTypeInvalid: "ส่งได้เฉพาะรูป {images} และวิดีโอ {videos}",
    outOfRange: "{label}ต้องอยู่ระหว่าง {min} ถึง {max}",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    invalidOption: "请选择有效的{label}",
    tooLong: "{label}不能超过 {max} 个字符",
    fileNameInvalid: "{label}不能包含文件夹或特殊字符",
    fileEmpty: "文件为空",
    fileTooLarge: "文件不能超过 {max} MB",
    imageTypeInvalid: "只能上传 {types} 格式的图片",
    audioTypeInvalid: "只能上传 {types} 格式的音频",
    chatTypeInvalid: "只能发送 {images} 图片和 {videos} 视频",
    outOfRange: "{label}必须在 {min} 到 {max} 之间",
};

const enLabels = {
    purpose: "Upload purpose",
    fileName: "File name",
    mimeType: "File type",
    fileSize: "File size",
    libraryType: "Library filter",
    pageSize: "Page size",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    purpose: "ຈຸດປະສົງການອັບໂຫຼດ",
    fileName: "ຊື່ໄຟລ໌",
    mimeType: "ປະເພດໄຟລ໌",
    fileSize: "ຂະໜາດໄຟລ໌",
    libraryType: "ຕົວກອງຄັງ",
    pageSize: "ຈຳນວນຕໍ່ໜ້າ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    purpose: "จุดประสงค์การอัปโหลด",
    fileName: "ชื่อไฟล์",
    mimeType: "ประเภทไฟล์",
    fileSize: "ขนาดไฟล์",
    libraryType: "ตัวกรองคลัง",
    pageSize: "จำนวนต่อหน้า",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    purpose: "上传用途",
    fileName: "文件名",
    mimeType: "文件类型",
    fileSize: "文件大小",
    libraryType: "媒体库筛选",
    pageSize: "每页数量",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
