import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

const en = {
    // generic
    required: "{label} is required",
    minLength: "{label} must be at least {min} characters",
    tooLong: "{label} must be at most {max} characters",
    invalidId: "Invalid ID",
    // journal
    journalRequired: "{label} is required",
    journalMoodInvalid: "{label} must be a valid mood",
    tooManyMoods: "Pick at most {max} moods for one day",
    duplicateMood: "The same mood was picked twice",
    journalEntryTooLong: "{label} must be at most {max} characters",
    // date
    invalidDateFormat: "Enter a valid date in YYYY-MM-DD format",
    dateInFuture: "Date cannot be in the future",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    minLength: "{label} ຕ້ອງມີຢ່າງໜ້ອຍ {min} ຕົວອັກສອນ",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidId: "ID ບໍ່ຖືກຕ້ອງ",
    journalRequired: "ກະລຸນາລະບຸ {label}",
    journalMoodInvalid: "ກະລຸນາເລືອກ {label} ທີ່ຖືກຕ້ອງ",
    tooManyMoods: "ເລືອກອາລົມໄດ້ບໍ່ເກີນ {max} ອັນຕໍ່ມື້",
    duplicateMood: "ເລືອກອາລົມດຽວກັນຊ້ຳ",
    journalEntryTooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidDateFormat: "ກະລຸນາໃສ່ວັນທີໃຫ້ຖືກຕ້ອງ ຮູບແບບ YYYY-MM-DD",
    dateInFuture: "ວັນທີຕ້ອງບໍ່ແມ່ນວັນທີໃນອະນາຄົດ",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    minLength: "{label}ต้องมีอย่างน้อย {min} ตัวอักษร",
    tooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
    invalidId: "ID ไม่ถูกต้อง",
    journalRequired: "กรุณาระบุ{label}",
    journalMoodInvalid: "กรุณาเลือก{label}ที่ถูกต้อง",
    tooManyMoods: "เลือกอารมณ์ได้ไม่เกิน {max} อย่างต่อวัน",
    duplicateMood: "เลือกอารมณ์เดียวกันซ้ำ",
    journalEntryTooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
    invalidDateFormat: "กรุณาใส่วันที่ให้ถูกต้องในรูปแบบ YYYY-MM-DD",
    dateInFuture: "วันที่ต้องไม่อยู่ในอนาคต",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    minLength: "{label}至少需要 {min} 个字符",
    tooLong: "{label}不能超过 {max} 个字符",
    invalidId: "ID 无效",
    journalRequired: "{label}不能为空",
    journalMoodInvalid: "请选择有效的{label}",
    tooManyMoods: "每天最多可选择 {max} 个心情",
    duplicateMood: "重复选择了同一个心情",
    journalEntryTooLong: "{label}不能超过 {max} 个字符",
    invalidDateFormat: "请输入有效日期，格式为 YYYY-MM-DD",
    dateInFuture: "日期不能晚于今天",
};

const enLabels = {
    input: "Input",
    date: "Date",
    journalEntry: "Journal entry",
    mood: "Mood",
    tag: "Tag",
    journalTitle: "Title",
    journalContent: "Your day",
    highlights: "Highlights",
    gratitude: "Gratitude",
    lessons: "Lessons",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    input: "ຂໍ້ມູນ",
    date: "ວັນທີ",
    journalEntry: "ບົດບັນທຶກ",
    mood: "ອາລົມ",
    tag: "ແທັກ",
    journalTitle: "ຫົວຂໍ້",
    journalContent: "ເລື່ອງລາວມື້ນີ້",
    highlights: "ຈຸດເດັ່ນ",
    gratitude: "ຄວາມຂອບໃຈ",
    lessons: "ບົດຮຽນ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    input: "ข้อมูล",
    date: "วันที่",
    journalEntry: "บันทึกประจำวัน",
    mood: "อารมณ์",
    tag: "แท็ก",
    journalTitle: "หัวข้อ",
    journalContent: "เรื่องราววันนี้",
    highlights: "เรื่องเด่น",
    gratitude: "สิ่งที่ขอบคุณ",
    lessons: "บทเรียน",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    input: "输入内容",
    date: "日期",
    journalEntry: "日记内容",
    mood: "心情",
    tag: "标签",
    journalTitle: "标题",
    journalContent: "今天的故事",
    highlights: "亮点",
    gratitude: "感恩",
    lessons: "收获",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });