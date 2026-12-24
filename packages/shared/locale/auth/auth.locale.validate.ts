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

const enLabels = {
    input: "Input",
    email: "Email",
    password: "Password",
    confirmPassword: "Confirm password",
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

const MESSAGES: Record<Locale, Record<ValidationMessageKey, string>> = { en, lo };
const LABELS: Record<Locale, Record<ValidationLabelKey, string>> = {
    en: enLabels,
    lo: loLabels,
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
