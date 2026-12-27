import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the personal-growth module (goals, habits, learning), en + lo + th + zh.

const en = {
    required: "{label} is required",
    tooLong: "{label} is too long",
    mustBeNumber: "{label} must be a number",
    mustBeInteger: "{label} must be a whole number",
    outOfRange: "{label} must be between {min} and {max}",
    invalidOption: "Select a valid {label}",
    invalidDateFormat: "Enter a valid date in YYYY-MM-DD format",
    dateInFuture: "Date cannot be in the future",
    dateRangeInvalid: "The start date must be on or before the target date",
    invalidUrl: "Enter a full link that starts with http:// or https://",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooLong: "{label} ຍາວເກີນໄປ",
    mustBeNumber: "{label} ຕ້ອງເປັນຕົວເລກ",
    mustBeInteger: "{label} ຕ້ອງເປັນຈຳນວນເຕັມ",
    outOfRange: "{label} ຕ້ອງຢູ່ລະຫວ່າງ {min} ແລະ {max}",
    invalidOption: "ກະລຸນາເລືອກ {label} ໃຫ້ຖືກຕ້ອງ",
    invalidDateFormat: "ກະລຸນາໃສ່ວັນທີໃຫ້ຖືກຕ້ອງ ຮູບແບບ YYYY-MM-DD",
    dateInFuture: "ວັນທີຕ້ອງບໍ່ແມ່ນວັນທີໃນອະນາຄົດ",
    dateRangeInvalid: "ວັນທີເລີ່ມຕ້ອງບໍ່ຫຼັງວັນທີເປົ້າໝາຍ",
    invalidUrl: "ກະລຸນາໃສ່ລິ້ງເຕັມທີ່ເລີ່ມດ້ວຍ http:// ຫຼື https://",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    tooLong: "{label}ยาวเกินไป",
    mustBeNumber: "{label}ต้องเป็นตัวเลข",
    mustBeInteger: "{label}ต้องเป็นจำนวนเต็ม",
    outOfRange: "{label}ต้องอยู่ระหว่าง {min} ถึง {max}",
    invalidOption: "กรุณาเลือก{label}ให้ถูกต้อง",
    invalidDateFormat: "กรุณาใส่วันที่ให้ถูกต้องในรูปแบบ YYYY-MM-DD",
    dateInFuture: "วันที่ต้องไม่อยู่ในอนาคต",
    dateRangeInvalid: "วันที่เริ่มต้องไม่อยู่หลังวันที่เป้าหมาย",
    invalidUrl: "กรุณาใส่ลิงก์เต็มที่ขึ้นต้นด้วย http:// หรือ https://",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    tooLong: "{label}过长",
    mustBeNumber: "{label}必须是数字",
    mustBeInteger: "{label}必须是整数",
    outOfRange: "{label}必须在 {min} 到 {max} 之间",
    invalidOption: "请选择有效的{label}",
    invalidDateFormat: "请输入有效日期，格式为 YYYY-MM-DD",
    dateInFuture: "日期不能晚于今天",
    dateRangeInvalid: "开始日期不能晚于目标日期",
    invalidUrl: "请输入以 http:// 或 https:// 开头的完整链接",
};

const enLabels = {
    // shared
    search: "Search",
    today: "Today's date",
    description: "Description",
    // goals
    goalTitle: "Goal title",
    goalStatus: "Goal status",
    startDate: "Start date",
    targetDate: "Target date",
    progress: "Progress",
    progressNote: "Progress note",
    // habits
    habitName: "Habit name",
    habitFrequency: "Frequency",
    habitTarget: "Times per week",
    habitIcon: "Icon",
    habitDate: "Habit date",
    habitDone: "Done",
    habitActive: "Active",
    // learning
    learningTitle: "What you learned",
    learningTopic: "Topic",
    learningMinutes: "Duration (minutes)",
    learningDate: "Date",
    learningUrl: "Resource link",
    learningNotes: "Notes",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    search: "ຄຳຄົ້ນຫາ",
    today: "ວັນທີມື້ນີ້",
    description: "ລາຍລະອຽດ",
    goalTitle: "ຊື່ເປົ້າໝາຍ",
    goalStatus: "ສະຖານະເປົ້າໝາຍ",
    startDate: "ວັນເລີ່ມ",
    targetDate: "ວັນເປົ້າໝາຍ",
    progress: "ຄວາມຄືບໜ້າ",
    progressNote: "ບັນທຶກຄວາມຄືບໜ້າ",
    habitName: "ຊື່ນິໄສ",
    habitFrequency: "ຄວາມຖີ່",
    habitTarget: "ຈຳນວນຄັ້ງຕໍ່ອາທິດ",
    habitIcon: "ໄອຄອນ",
    habitDate: "ວັນທີຂອງນິໄສ",
    habitDone: "ເຮັດແລ້ວ",
    habitActive: "ໃຊ້ງານ",
    learningTitle: "ສິ່ງທີ່ຮຽນ",
    learningTopic: "ໝວດ",
    learningMinutes: "ໄລຍະເວລາ (ນາທີ)",
    learningDate: "ວັນທີ",
    learningUrl: "ລິ້ງແຫຼ່ງຮຽນ",
    learningNotes: "ໝາຍເຫດ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    search: "คำค้นหา",
    today: "วันที่วันนี้",
    description: "รายละเอียด",
    goalTitle: "ชื่อเป้าหมาย",
    goalStatus: "สถานะเป้าหมาย",
    startDate: "วันที่เริ่ม",
    targetDate: "วันที่เป้าหมาย",
    progress: "ความคืบหน้า",
    progressNote: "บันทึกความคืบหน้า",
    habitName: "ชื่อนิสัย",
    habitFrequency: "ความถี่",
    habitTarget: "จำนวนครั้งต่อสัปดาห์",
    habitIcon: "ไอคอน",
    habitDate: "วันที่ของนิสัย",
    habitDone: "ทำแล้ว",
    habitActive: "ใช้งาน",
    learningTitle: "สิ่งที่เรียนรู้",
    learningTopic: "หมวด",
    learningMinutes: "ระยะเวลา (นาที)",
    learningDate: "วันที่",
    learningUrl: "ลิงก์แหล่งเรียนรู้",
    learningNotes: "หมายเหตุ",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    search: "搜索内容",
    today: "今天的日期",
    description: "描述",
    goalTitle: "目标名称",
    goalStatus: "目标状态",
    startDate: "开始日期",
    targetDate: "目标日期",
    progress: "进度",
    progressNote: "进度备注",
    habitName: "习惯名称",
    habitFrequency: "频率",
    habitTarget: "每周次数",
    habitIcon: "图标",
    habitDate: "习惯日期",
    habitDone: "已完成",
    habitActive: "启用",
    learningTitle: "学习内容",
    learningTopic: "主题",
    learningMinutes: "时长（分钟）",
    learningDate: "日期",
    learningUrl: "学习资源链接",
    learningNotes: "备注",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
