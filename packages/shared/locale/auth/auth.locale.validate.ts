import type { Locale } from "../common/common.locale.type";
import {
    interpolateValidationMessage,
    type ValidationMessageParams,
} from "../common/common.locale.constants";

const DEFAULT_LOCALE = "en" as Locale;

type Params = ValidationMessageParams;

const en = {
    // generic
    required: "{label} is required",
    minLength: "{label} must be at least {min} characters",
    tooLong: "{label} is too long",
    // password
    lowercase: "{label} must contain a lowercase letter",
    uppercase: "{label} must contain an uppercase letter",
    number: "{label} must contain a number",
    special: "{label} must contain a special character",
    confirmMismatch: "Confirm password must match password",
    sameAsCurrent: "The new password must be different from the current one",
    // email / phone / otp
    invalidEmail: "Invalid email format",
    phoneInvalid:
        "{label} must be a valid Lao mobile number (e.g. +8562012345678 or 02012345678)",
    noHtml: "{label} cannot contain HTML tags or script characters (<, >).",
    noLinks: "{label} cannot contain links (http://, https://, www.).",
    otpLength: "OTP must be exactly 6 digits",
    otpDigits: "OTP must contain only numbers",
    // birthday
    birthdayRequired: "Date of birth is required.",
    birthdayFormat: "Invalid date format.",
    birthdayCalendar: "Invalid calendar date.",
    birthdayFuture: "Birthday cannot be a future date.",
    birthdayTooOld: "Age should not exceed 120 years.",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    minLength: "{label} ຕ້ອງມີຢ່າງໜ້ອຍ {min} ຕົວອັກສອນ",
    tooLong: "{label} ຍາວເກີນໄປ",
    lowercase: "{label} ຕ້ອງມີຕົວອັກສອນພິມນ້ອຍ",
    uppercase: "{label} ຕ້ອງມີຕົວອັກສອນພິມໃຫຍ່",
    number: "{label} ຕ້ອງມີຕົວເລກ",
    special: "{label} ຕ້ອງມີຕົວອັກສອນພິເສດ",
    confirmMismatch: "ການຢືນຢັນລະຫັດຜ່ານຕ້ອງກົງກັບລະຫັດຜ່ານ",
    sameAsCurrent: "ລະຫັດຜ່ານໃໝ່ຕ້ອງແຕກຕ່າງຈາກລະຫັດຜ່ານປັດຈຸບັນ",
    invalidEmail: "ຮູບແບບອີເມວບໍ່ຖືກຕ້ອງ",
    phoneInvalid:
        "{label} ຕ້ອງເປັນເບີມືຖືລາວທີ່ຖືກຕ້ອງ (ຕົວຢ່າງ +8562012345678 ຫຼື 02012345678)",
    noHtml: "{label} ຕ້ອງບໍ່ມີແທັກ HTML ຫຼື ຕົວອັກສອນສະຄຣິບ (<, >).",
    noLinks: "{label} ຕ້ອງບໍ່ມີລິ້ງ (http://, https://, www.).",
    otpLength: "OTP ຕ້ອງມີ 6 ຕົວເລກພໍດີ",
    otpDigits: "OTP ຕ້ອງມີແຕ່ຕົວເລກເທົ່ານັ້ນ",
    birthdayRequired: "ກະລຸນາລະບຸວັນເດືອນປີເກີດ.",
    birthdayFormat: "ຮູບແບບວັນທີບໍ່ຖືກຕ້ອງ.",
    birthdayCalendar: "ວັນທີບໍ່ມີໃນປະຕິທິນ.",
    birthdayFuture: "ວັນເກີດບໍ່ສາມາດເປັນວັນທີໃນອະນາຄົດ.",
    birthdayTooOld: "ອາຍຸຕ້ອງບໍ່ເກີນ 120 ປີ.",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    minLength: "{label}ต้องมีอย่างน้อย {min} ตัวอักษร",
    tooLong: "{label}ยาวเกินไป",
    lowercase: "{label}ต้องมีตัวพิมพ์เล็ก",
    uppercase: "{label}ต้องมีตัวพิมพ์ใหญ่",
    number: "{label}ต้องมีตัวเลข",
    special: "{label}ต้องมีอักขระพิเศษ",
    confirmMismatch: "การยืนยันรหัสผ่านต้องตรงกับรหัสผ่าน",
    sameAsCurrent: "รหัสผ่านใหม่ต้องแตกต่างจากรหัสผ่านปัจจุบัน",
    invalidEmail: "รูปแบบอีเมลไม่ถูกต้อง",
    phoneInvalid: "{label}ต้องเป็นเบอร์มือถือลาวที่ถูกต้อง (เช่น +8562012345678 หรือ 02012345678)",
    noHtml: "{label}ต้องไม่มีแท็ก HTML หรืออักขระสคริปต์ (<, >)",
    noLinks: "{label}ต้องไม่มีลิงก์ (http://, https://, www.)",
    otpLength: "OTP ต้องเป็นตัวเลข 6 หลัก",
    otpDigits: "OTP ต้องเป็นตัวเลขเท่านั้น",
    birthdayRequired: "กรุณาระบุวันเกิด",
    birthdayFormat: "รูปแบบวันที่ไม่ถูกต้อง",
    birthdayCalendar: "วันที่นี้ไม่มีอยู่ในปฏิทิน",
    birthdayFuture: "วันเกิดต้องไม่เป็นวันที่ในอนาคต",
    birthdayTooOld: "อายุต้องไม่เกิน 120 ปี",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label}不能为空",
    minLength: "{label}至少需要 {min} 个字符",
    tooLong: "{label}过长",
    lowercase: "{label}必须包含小写字母",
    uppercase: "{label}必须包含大写字母",
    number: "{label}必须包含数字",
    special: "{label}必须包含特殊字符",
    confirmMismatch: "两次输入的密码必须一致",
    sameAsCurrent: "新密码必须与当前密码不同",
    invalidEmail: "邮箱格式不正确",
    phoneInvalid: "{label}必须是有效的老挝手机号码（例如 +8562012345678 或 02012345678）",
    noHtml: "{label}不能包含 HTML 标签或脚本字符（<、>）。",
    noLinks: "{label}不能包含链接（http://、https://、www.）。",
    otpLength: "验证码必须是 6 位数字",
    otpDigits: "验证码只能包含数字",
    birthdayRequired: "请填写出生日期。",
    birthdayFormat: "日期格式不正确。",
    birthdayCalendar: "该日期不存在。",
    birthdayFuture: "出生日期不能是将来的日期。",
    birthdayTooOld: "年龄不能超过 120 岁。",
};

const enLabels = {
    input: "Input",
    email: "Email",
    password: "Password",
    confirmPassword: "Confirm password",
    currentPassword: "Current password",
    otp: "OTP",
    phoneNumber: "Phone number",
    whatsAppPhoneNumber: "WhatsApp phone number",
    searchQuery: "Search Query",
    fullName: "FullName",
    firstName: "FirstName",
    lastName: "LastName",
    village: "Village",
    district: "District",
    province: "Province",
    deviceName: "Device name",
    challengeId: "Challenge ID",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    input: "ຂໍ້ມູນນຳເຂົ້າ",
    email: "ອີເມວ",
    password: "ລະຫັດຜ່ານ",
    confirmPassword: "ຢືນຢັນລະຫັດຜ່ານ",
    currentPassword: "ລະຫັດຜ່ານປັດຈຸບັນ",
    otp: "OTP",
    phoneNumber: "ເບີໂທລະສັບ",
    whatsAppPhoneNumber: "ເບີ WhatsApp",
    searchQuery: "ຄຳຄົ້ນຫາ",
    fullName: "ຊື່ເຕັມ",
    firstName: "ຊື່",
    lastName: "ນາມສະກຸນ",
    village: "ບ້ານ",
    district: "ເມືອງ",
    province: "ແຂວງ",
    deviceName: "ຊື່ອຸປະກອນ",
    challengeId: "ID ຄຳຂໍຢັ້ງຢືນ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    input: "ข้อมูล",
    email: "อีเมล",
    password: "รหัสผ่าน",
    confirmPassword: "ยืนยันรหัสผ่าน",
    currentPassword: "รหัสผ่านปัจจุบัน",
    otp: "รหัส OTP",
    phoneNumber: "เบอร์โทรศัพท์",
    whatsAppPhoneNumber: "เบอร์ WhatsApp",
    searchQuery: "คำค้นหา",
    fullName: "ชื่อเต็ม",
    firstName: "ชื่อ",
    lastName: "นามสกุล",
    village: "หมู่บ้าน",
    district: "เมือง",
    province: "แขวง",
    deviceName: "ชื่ออุปกรณ์",
    challengeId: "รหัสคำขอยืนยัน",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    input: "输入内容",
    email: "邮箱",
    password: "密码",
    confirmPassword: "确认密码",
    currentPassword: "当前密码",
    otp: "验证码",
    phoneNumber: "电话号码",
    whatsAppPhoneNumber: "WhatsApp 号码",
    searchQuery: "搜索内容",
    fullName: "全名",
    firstName: "名字",
    lastName: "姓氏",
    village: "村",
    district: "县",
    province: "省",
    deviceName: "设备名称",
    challengeId: "验证请求 ID",
};

const MESSAGES: Record<Locale, Record<ValidationMessageKey, string>> = { en, lo, th, zh };
const LABELS: Record<Locale, Record<ValidationLabelKey, string>> = {
    en: enLabels,
    lo: loLabels,
    th: thLabels,
    zh: zhLabels,
};

export const getValidationMessage = (
    locale: Locale | undefined,
    key: ValidationMessageKey,
    params?: Params
): string => {
    const table = MESSAGES[locale ?? DEFAULT_LOCALE] ?? MESSAGES[DEFAULT_LOCALE];
    return interpolateValidationMessage(table[key], params);
};

export const getValidationLabel = (
    locale: Locale | undefined,
    key: ValidationLabelKey
): string => {
    const table = LABELS[locale ?? DEFAULT_LOCALE] ?? LABELS[DEFAULT_LOCALE];
    return table[key];
};
