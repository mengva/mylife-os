import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the settings module (profile, preferences, activity history, backup), en + lo + th + zh.

const en = {
    required: "{label} is required",
    tooLong: "{label} is too long",
    invalidOption: "Select a valid {label}",
    invalidDateFormat: "Enter a valid date in YYYY-MM-DD format",
    dateInFuture: "Date cannot be in the future",
    invalidDateTime: "Enter a valid {label}",
    dateRangeInvalid: "The start date must be on or before the end date",
    selectAtLeastOne: "Select at least one {label}",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooLong: "{label} ຍາວເກີນໄປ",
    invalidOption: "ກະລຸນາເລືອກ {label} ໃຫ້ຖືກຕ້ອງ",
    invalidDateFormat: "ກະລຸນາໃສ່ວັນທີໃຫ້ຖືກຕ້ອງ ຮູບແບບ YYYY-MM-DD",
    dateInFuture: "ວັນທີຕ້ອງບໍ່ແມ່ນວັນທີໃນອະນາຄົດ",
    invalidDateTime: "ກະລຸນາໃສ່ {label} ໃຫ້ຖືກຕ້ອງ",
    dateRangeInvalid: "ວັນທີເລີ່ມຕ້ອງບໍ່ຫຼັງວັນທີສິ້ນສຸດ",
    selectAtLeastOne: "ກະລຸນາເລືອກ {label} ຢ່າງໜ້ອຍໜຶ່ງລາຍການ",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    tooLong: "{label}ยาวเกินไป",
    invalidOption: "กรุณาเลือก{label}ให้ถูกต้อง",
    invalidDateFormat: "กรุณาใส่วันที่ให้ถูกต้องในรูปแบบ YYYY-MM-DD",
    dateInFuture: "วันที่ต้องไม่อยู่ในอนาคต",
    invalidDateTime: "กรุณาใส่{label}ให้ถูกต้อง",
    dateRangeInvalid: "วันที่เริ่มต้องไม่อยู่หลังวันที่สิ้นสุด",
    selectAtLeastOne: "กรุณาเลือก{label}อย่างน้อยหนึ่งรายการ",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    tooLong: "{label}过长",
    invalidOption: "请选择有效的{label}",
    invalidDateFormat: "请输入有效日期，格式为 YYYY-MM-DD",
    dateInFuture: "日期不能晚于今天",
    invalidDateTime: "请输入有效的{label}",
    dateRangeInvalid: "开始日期不能晚于结束日期",
    selectAtLeastOne: "请至少选择一个{label}",
};

const enLabels = {
    // profile
    englishFirstName: "English first name",
    englishLastName: "English last name",
    nationality: "Nationality",
    ethnicGroup: "Ethnic group",
    religion: "Religion",
    country: "Country",
    province: "Province",
    district: "District",
    village: "Village",
    dateOfBirth: "Date of birth",
    gender: "Gender",
    bio: "Bio",
    // preferences
    currency: "Currency",
    language: "Language",
    timezone: "Time zone",
    dateFormat: "Date format",
    theme: "Theme",
    weekStartsOn: "First day of the week",
    // activity history
    search: "Search",
    action: "Action",
    entity: "Entity",
    fromDate: "From date",
    toDate: "To date",
    // backup
    backupSection: "data section",
    // trash
    trashEntity: "item type",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    englishFirstName: "ຊື່ (ພາສາອັງກິດ)",
    englishLastName: "ນາມສະກຸນ (ພາສາອັງກິດ)",
    nationality: "ສັນຊາດ",
    ethnicGroup: "ຊົນເຜົ່າ",
    religion: "ສາສະໜາ",
    country: "ປະເທດ",
    province: "ແຂວງ",
    district: "ເມືອງ",
    village: "ບ້ານ",
    dateOfBirth: "ວັນເດືອນປີເກີດ",
    gender: "ເພດ",
    bio: "ກ່ຽວກັບຂ້ອຍ",
    currency: "ສະກຸນເງິນ",
    language: "ພາສາ",
    timezone: "ເຂດເວລາ",
    dateFormat: "ຮູບແບບວັນທີ",
    theme: "ຮູບແບບສີ",
    weekStartsOn: "ມື້ທຳອິດຂອງອາທິດ",
    search: "ຄຳຄົ້ນຫາ",
    action: "ການກະທຳ",
    entity: "ປະເພດຂໍ້ມູນ",
    fromDate: "ວັນທີເລີ່ມ",
    toDate: "ວັນທີສິ້ນສຸດ",
    backupSection: "ໝວດຂໍ້ມູນ",
    trashEntity: "ປະເພດລາຍການ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    englishFirstName: "ชื่อ (ภาษาอังกฤษ)",
    englishLastName: "นามสกุล (ภาษาอังกฤษ)",
    nationality: "สัญชาติ",
    ethnicGroup: "ชนเผ่า",
    religion: "ศาสนา",
    country: "ประเทศ",
    province: "แขวง",
    district: "เมือง",
    village: "หมู่บ้าน",
    dateOfBirth: "วันเกิด",
    gender: "เพศ",
    bio: "เกี่ยวกับฉัน",
    currency: "สกุลเงิน",
    language: "ภาษา",
    timezone: "เขตเวลา",
    dateFormat: "รูปแบบวันที่",
    theme: "ธีม",
    weekStartsOn: "วันแรกของสัปดาห์",
    search: "คำค้นหา",
    action: "การกระทำ",
    entity: "ประเภทข้อมูล",
    fromDate: "วันที่เริ่ม",
    toDate: "วันที่สิ้นสุด",
    backupSection: "หมวดข้อมูล",
    trashEntity: "ประเภทรายการ",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    englishFirstName: "英文名",
    englishLastName: "英文姓",
    nationality: "国籍",
    ethnicGroup: "民族",
    religion: "宗教",
    country: "国家",
    province: "省",
    district: "县",
    village: "村",
    dateOfBirth: "出生日期",
    gender: "性别",
    bio: "个人简介",
    currency: "货币",
    language: "语言",
    timezone: "时区",
    dateFormat: "日期格式",
    theme: "主题模式",
    weekStartsOn: "每周第一天",
    search: "搜索内容",
    action: "操作",
    entity: "数据类型",
    fromDate: "开始日期",
    toDate: "结束日期",
    backupSection: "数据部分",
    trashEntity: "项目类型",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
