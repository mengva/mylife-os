import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

const en = {
    // generic
    required: "{label} is required",
    minLength: "{label} must be at least {min} characters",
    tooLong: "{label} must be at most {max} characters",
    invalidId: "Invalid ID",
    // activity
    activityRequired: "{label} is required",
    activityNameTooLong: "{label} must be at most {max} characters",
    activityDescriptionTooLong: "{label} must be at most {max} characters",
    invalidDateFormat: "Enter a valid date in YYYY-MM-DD format",
    dateInFuture: "Date cannot be in the future",
    invalidDateTime: "Enter a valid date and time",
    invalidTime: "Enter a valid time in HH:mm format",
    endBeforeStart: "{label} must be after the start time",
    invalidColor: "Choose a colour from the list",
    rangeInvalid: "The end of the date range must be after its start",
    rangeTooLong: "The date range can be at most {max} days",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    minLength: "{label} ຕ້ອງມີຢ່າງໜ້ອຍ {min} ຕົວອັກສອນ",
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidId: "ID ບໍ່ຖືກຕ້ອງ",
    activityRequired: "ກະລຸນາລະບຸ {label}",
    activityNameTooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    activityDescriptionTooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
    invalidDateFormat: "ກະລຸນາໃສ່ວັນທີໃຫ້ຖືກຕ້ອງ ຮູບແບບ YYYY-MM-DD",
    dateInFuture: "ວັນທີຕ້ອງບໍ່ແມ່ນວັນທີໃນອະນາຄົດ",
    invalidDateTime: "ກະລຸນາໃສ່ວັນທີ ແລະ ເວລາໃຫ້ຖືກຕ້ອງ",
    invalidTime: "ກະລຸນາໃສ່ເວລາໃຫ້ຖືກຕ້ອງ ຮູບແບບ HH:mm",
    endBeforeStart: "{label} ຕ້ອງຢູ່ຫຼັງເວລາເລີ່ມ",
    invalidColor: "ກະລຸນາເລືອກສີຈາກລາຍການ",
    rangeInvalid: "ວັນທີສິ້ນສຸດຂອງຊ່ວງເວລາຕ້ອງຢູ່ຫຼັງວັນທີເລີ່ມ",
    rangeTooLong: "ຊ່ວງເວລາຍາວໄດ້ສູງສຸດ {max} ມື້",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    minLength: "{label}ต้องมีอย่างน้อย {min} ตัวอักษร",
    tooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
    invalidId: "ID ไม่ถูกต้อง",
    activityRequired: "กรุณาระบุ{label}",
    activityNameTooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
    activityDescriptionTooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
    invalidDateFormat: "กรุณาใส่วันที่ให้ถูกต้องในรูปแบบ YYYY-MM-DD",
    dateInFuture: "วันที่ต้องไม่อยู่ในอนาคต",
    invalidDateTime: "กรุณาใส่วันที่และเวลาให้ถูกต้อง",
    invalidTime: "กรุณาใส่เวลาให้ถูกต้องในรูปแบบ HH:mm",
    endBeforeStart: "{label}ต้องอยู่หลังเวลาเริ่ม",
    invalidColor: "กรุณาเลือกสีจากรายการ",
    rangeInvalid: "วันสิ้นสุดของช่วงเวลาต้องอยู่หลังวันเริ่ม",
    rangeTooLong: "ช่วงเวลายาวได้สูงสุด {max} วัน",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    minLength: "{label}至少需要 {min} 个字符",
    tooLong: "{label}不能超过 {max} 个字符",
    invalidId: "ID 无效",
    activityRequired: "{label}不能为空",
    activityNameTooLong: "{label}不能超过 {max} 个字符",
    activityDescriptionTooLong: "{label}不能超过 {max} 个字符",
    invalidDateFormat: "请输入有效日期，格式为 YYYY-MM-DD",
    dateInFuture: "日期不能晚于今天",
    invalidDateTime: "请输入有效的日期和时间",
    invalidTime: "请输入有效时间，格式为 HH:mm",
    endBeforeStart: "{label}必须晚于开始时间",
    invalidColor: "请从列表中选择颜色",
    rangeInvalid: "日期范围的结束必须晚于开始",
    rangeTooLong: "日期范围最多为 {max} 天",
};

const enLabels = {
    input: "Input",
    date: "Date",
    activityName: "Activity name",
    activityDescription: "Activity description",
    activityCategory: "Activity category",
    tag: "Tag",
    activityTitle: "Title",
    location: "Location",
    startAt: "Start",
    endAt: "End",
    startTime: "Start time",
    endTime: "End time",
    categoryName: "Category name",
    categoryColor: "Category colour",
    from: "From",
    to: "To",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    input: "ຂໍ້ມູນ",
    date: "ວັນທີ",
    activityName: "ຊື່ກິດຈະກຳ",
    activityDescription: "ລາຍລະອຽດກິດຈະກຳ",
    activityCategory: "ໝວດໝູ່ກິດຈະກຳ",
    tag: "ແທັກ",
    activityTitle: "ຫົວຂໍ້",
    location: "ສະຖານທີ່",
    startAt: "ເວລາເລີ່ມ",
    endAt: "ເວລາສິ້ນສຸດ",
    startTime: "ເວລາເລີ່ມ",
    endTime: "ເວລາສິ້ນສຸດ",
    categoryName: "ຊື່ໝວດໝູ່",
    categoryColor: "ສີໝວດໝູ່",
    from: "ຈາກ",
    to: "ຫາ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    input: "ข้อมูล",
    date: "วันที่",
    activityName: "ชื่อกิจกรรม",
    activityDescription: "รายละเอียดกิจกรรม",
    activityCategory: "หมวดหมู่กิจกรรม",
    tag: "แท็ก",
    activityTitle: "หัวข้อ",
    location: "สถานที่",
    startAt: "เวลาเริ่ม",
    endAt: "เวลาสิ้นสุด",
    startTime: "เวลาเริ่ม",
    endTime: "เวลาสิ้นสุด",
    categoryName: "ชื่อหมวดหมู่",
    categoryColor: "สีหมวดหมู่",
    from: "จาก",
    to: "ถึง",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    input: "输入内容",
    date: "日期",
    activityName: "活动名称",
    activityDescription: "活动描述",
    activityCategory: "活动分类",
    tag: "标签",
    activityTitle: "标题",
    location: "地点",
    startAt: "开始时间",
    endAt: "结束时间",
    startTime: "开始时间",
    endTime: "结束时间",
    categoryName: "分类名称",
    categoryColor: "分类颜色",
    from: "从",
    to: "到",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });