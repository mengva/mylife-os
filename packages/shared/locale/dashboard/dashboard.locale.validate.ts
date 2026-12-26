import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the dashboard module (en + lo + th + zh).

const en = {
    required: "{label} is required",
    invalidDateFormat: "Enter a valid date in YYYY/MM/DD format",
    dateRangeInvalid: "The start date must be on or before the end date",
    rangeTooLong: "The period can be at most {max} days",
    invalidTimezone: "{label} must be a whole number between {min} and {max}",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    invalidDateFormat: "ກະລຸນາໃສ່ວັນທີໃຫ້ຖືກຕ້ອງ ຮູບແບບ YYYY/MM/DD",
    dateRangeInvalid: "ວັນທີເລີ່ມຕ້ອງບໍ່ຫຼັງວັນທີສິ້ນສຸດ",
    rangeTooLong: "ໄລຍະເວລາຕ້ອງບໍ່ເກີນ {max} ມື້",
    invalidTimezone: "{label} ຕ້ອງເປັນຈຳນວນເຕັມລະຫວ່າງ {min} ແລະ {max}",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    invalidDateFormat: "กรุณาใส่วันที่ให้ถูกต้องในรูปแบบ YYYY/MM/DD",
    dateRangeInvalid: "วันที่เริ่มต้องไม่อยู่หลังวันที่สิ้นสุด",
    rangeTooLong: "ช่วงเวลาต้องไม่เกิน {max} วัน",
    invalidTimezone: "{label}ต้องเป็นจำนวนเต็มระหว่าง {min} ถึง {max}",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    invalidDateFormat: "请输入有效日期，格式为 YYYY/MM/DD",
    dateRangeInvalid: "开始日期不能晚于结束日期",
    rangeTooLong: "时间段最多为 {max} 天",
    invalidTimezone: "{label}必须是 {min} 到 {max} 之间的整数",
};

const enLabels = {
    startDate: "Start date",
    endDate: "End date",
    timezoneOffset: "Timezone offset",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    startDate: "ວັນທີເລີ່ມ",
    endDate: "ວັນທີສິ້ນສຸດ",
    timezoneOffset: "ເຂດເວລາ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    startDate: "วันที่เริ่ม",
    endDate: "วันที่สิ้นสุด",
    timezoneOffset: "ค่าต่างเขตเวลา",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    startDate: "开始日期",
    endDate: "结束日期",
    timezoneOffset: "时区偏移",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
