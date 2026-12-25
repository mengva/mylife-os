import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Shared finance validation text (amounts, notes, dates, enums) used by every finance feature.

const en = {
    required: "{label} is required",
    tooLong: "{label} is too long",
    mustBeNumber: "{label} must be a number",
    mustBeInteger: "{label} must be a whole number",
    tooManyDecimals: "{label} can have at most {max} decimals",
    currencyNoDecimals: "Amounts in {currency} cannot have decimals",
    sameCurrencyAmounts: "Both sides use the same currency, so the two amounts must be the same",
    mustBePositive: "{label} must be greater than 0",
    mustNotBeNegative: "{label} cannot be negative",
    tooLarge: "{label} is too large",
    outOfRange: "{label} must be between {min} and {max}",
    invalidOption: "Select a valid {label}",
    invalidDateFormat: "Enter a valid date in YYYY-MM-DD format",
    dateInFuture: "Date cannot be in the future",
    dateRangeInvalid: "The start date must be on or before the end date",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooLong: "{label} ຍາວເກີນໄປ",
    mustBeNumber: "{label} ຕ້ອງເປັນຕົວເລກ",
    mustBeInteger: "{label} ຕ້ອງເປັນຈຳນວນເຕັມ",
    tooManyDecimals: "{label} ໃສ່ເລກທົດສະນິຍົມໄດ້ບໍ່ເກີນ {max} ຕຳແໜ່ງ",
    currencyNoDecimals: "ຈຳນວນເງິນ {currency} ໃສ່ເລກທົດສະນິຍົມບໍ່ໄດ້",
    sameCurrencyAmounts: "ທັງສອງຝ່າຍໃຊ້ສະກຸນເງິນດຽວກັນ ສອງຈຳນວນຈຶ່ງຕ້ອງເທົ່າກັນ",
    mustBePositive: "{label} ຕ້ອງຫຼາຍກວ່າ 0",
    mustNotBeNegative: "{label} ຕ້ອງບໍ່ຕິດລົບ",
    tooLarge: "{label} ໃຫຍ່ເກີນໄປ",
    outOfRange: "{label} ຕ້ອງຢູ່ລະຫວ່າງ {min} ແລະ {max}",
    invalidOption: "ກະລຸນາເລືອກ {label} ໃຫ້ຖືກຕ້ອງ",
    invalidDateFormat: "ກະລຸນາໃສ່ວັນທີໃຫ້ຖືກຕ້ອງ ຮູບແບບ YYYY-MM-DD",
    dateInFuture: "ວັນທີຕ້ອງບໍ່ແມ່ນວັນທີໃນອະນາຄົດ",
    dateRangeInvalid: "ວັນທີເລີ່ມຕ້ອງບໍ່ຫຼັງວັນທີສິ້ນສຸດ",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    tooLong: "{label}ยาวเกินไป",
    mustBeNumber: "{label}ต้องเป็นตัวเลข",
    mustBeInteger: "{label}ต้องเป็นจำนวนเต็ม",
    tooManyDecimals: "{label}ใส่ทศนิยมได้ไม่เกิน {max} ตำแหน่ง",
    currencyNoDecimals: "จำนวนเงิน {currency} ใส่ทศนิยมไม่ได้",
    sameCurrencyAmounts: "ทั้งสองฝั่งใช้สกุลเงินเดียวกัน สองจำนวนจึงต้องเท่ากัน",
    mustBePositive: "{label}ต้องมากกว่า 0",
    mustNotBeNegative: "{label}ต้องไม่ติดลบ",
    tooLarge: "{label}มากเกินไป",
    outOfRange: "{label}ต้องอยู่ระหว่าง {min} ถึง {max}",
    invalidOption: "กรุณาเลือก{label}ให้ถูกต้อง",
    invalidDateFormat: "กรุณาใส่วันที่ให้ถูกต้องในรูปแบบ YYYY-MM-DD",
    dateInFuture: "วันที่ต้องไม่อยู่ในอนาคต",
    dateRangeInvalid: "วันที่เริ่มต้องไม่อยู่หลังวันที่สิ้นสุด",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    tooLong: "{label}过长",
    mustBeNumber: "{label}必须是数字",
    mustBeInteger: "{label}必须是整数",
    tooManyDecimals: "{label}最多只能有 {max} 位小数",
    currencyNoDecimals: "{currency} 金额不能有小数",
    sameCurrencyAmounts: "两边使用相同的货币，因此两个金额必须一致",
    mustBePositive: "{label}必须大于 0",
    mustNotBeNegative: "{label}不能为负数",
    tooLarge: "{label}过大",
    outOfRange: "{label}必须在 {min} 到 {max} 之间",
    invalidOption: "请选择有效的{label}",
    invalidDateFormat: "请输入有效日期，格式为 YYYY-MM-DD",
    dateInFuture: "日期不能晚于今天",
    dateRangeInvalid: "开始日期不能晚于结束日期",
};

const enLabels = {
    amount: "Amount",
    note: "Note",
    date: "Date",
    fromDate: "Start date",
    toDate: "End date",
    description: "Description",
    search: "Search",
    page: "Page",
    limit: "Page size",
    status: "Status",
    accountType: "Account type",
    categoryType: "Category type",
    transactionType: "Transaction type",
    bucket: "Budget bucket",
    debtDirection: "Debt direction",
    debtStatus: "Debt status",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    amount: "ຈຳນວນເງິນ",
    note: "ໝາຍເຫດ",
    date: "ວັນທີ",
    fromDate: "ວັນທີເລີ່ມ",
    toDate: "ວັນທີສິ້ນສຸດ",
    description: "ລາຍລະອຽດ",
    search: "ຄຳຄົ້ນຫາ",
    page: "ໜ້າ",
    limit: "ຈຳນວນຕໍ່ໜ້າ",
    status: "ສະຖານະ",
    accountType: "ປະເພດບັນຊີ",
    categoryType: "ປະເພດໝວດໝູ່",
    transactionType: "ປະເພດລາຍການ",
    bucket: "ກຸ່ມງົບປະມານ",
    debtDirection: "ປະເພດໜີ້",
    debtStatus: "ສະຖານະໜີ້",
};

const thLabels: Record<ValidationLabelKey, string> = {
    amount: "จำนวนเงิน",
    note: "หมายเหตุ",
    date: "วันที่",
    fromDate: "วันที่เริ่ม",
    toDate: "วันที่สิ้นสุด",
    description: "รายละเอียด",
    search: "คำค้นหา",
    page: "หน้า",
    limit: "จำนวนต่อหน้า",
    status: "สถานะ",
    accountType: "ประเภทบัญชี",
    categoryType: "ประเภทหมวดหมู่",
    transactionType: "ประเภทรายการ",
    bucket: "กลุ่มงบประมาณ",
    debtDirection: "ประเภทหนี้",
    debtStatus: "สถานะหนี้",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    amount: "金额",
    note: "备注",
    date: "日期",
    fromDate: "开始日期",
    toDate: "结束日期",
    description: "描述",
    search: "搜索内容",
    page: "页码",
    limit: "每页数量",
    status: "状态",
    accountType: "账户类型",
    categoryType: "分类类型",
    transactionType: "交易类型",
    bucket: "预算分组",
    debtDirection: "债务类型",
    debtStatus: "债务状态",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
