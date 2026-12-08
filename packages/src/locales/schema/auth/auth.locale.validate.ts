import { Locale } from "../../../../../apps/mylife-os-server/src/server/trpc/trpc.context";

const DEFAULT_LOCALE = "en" as Locale;

type Params = Record<string, string | number>;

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
    // file
    fileDataRequired: "File data is required",
    base64Invalid: "Invalid Base64 Data URI format",
    magicBytes: "Security Alert: File header does not match valid file signature.",
    fileNameRequired: "File name is required",
    fileNameTooLong: "File name is too long",
    fileNameInvalidChars: "File name contains invalid characters.",
    fileNamePath: "File name cannot contain path separators or '..'.",
    fileTypeInvalid: "Invalid file type. Allowed: {types}",
    fileSizeZero: "File size must be greater than 0 bytes",
    fileSizeMax: "File size cannot exceed {max}MB",
    mimeMismatch: "File data MIME type does not match fileType.",
    filesEmpty: "Document file cannot be empty",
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
    fileDataRequired: "ຕ້ອງມີຂໍ້ມູນໄຟລ໌",
    base64Invalid: "ຮູບແບບ Base64 Data URI ບໍ່ຖືກຕ້ອງ",
    magicBytes: "ແຈ້ງເຕືອນຄວາມປອດໄພ: ສ່ວນຫົວຂອງໄຟລ໌ບໍ່ກົງກັບລາຍເຊັນໄຟລ໌ທີ່ຖືກຕ້ອງ.",
    fileNameRequired: "ຕ້ອງມີຊື່ໄຟລ໌",
    fileNameTooLong: "ຊື່ໄຟລ໌ຍາວເກີນໄປ",
    fileNameInvalidChars: "ຊື່ໄຟລ໌ມີຕົວອັກສອນທີ່ບໍ່ອະນຸຍາດ.",
    fileNamePath: "ຊື່ໄຟລ໌ຕ້ອງບໍ່ມີຕົວແບ່ງເສັ້ນທາງ ຫຼື '..'.",
    fileTypeInvalid: "ປະເພດໄຟລ໌ບໍ່ຖືກຕ້ອງ. ອະນຸຍາດ: {types}",
    fileSizeZero: "ຂະໜາດໄຟລ໌ຕ້ອງຫຼາຍກວ່າ 0 ໄບຕ໌",
    fileSizeMax: "ຂະໜາດໄຟລ໌ຕ້ອງບໍ່ເກີນ {max}MB",
    mimeMismatch: "ປະເພດ MIME ຂອງຂໍ້ມູນໄຟລ໌ບໍ່ກົງກັບ fileType.",
    filesEmpty: "ໄຟລ໌ເອກະສານຕ້ອງບໍ່ວ່າງ",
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
    challengeId: "Challenge ID",
    deviceId: "Device ID",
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
    challengeId: "ID ຄຳຂໍຢັ້ງຢືນ",
    deviceId: "ID ອຸປະກອນ",
};

const MESSAGES: Record<Locale, Record<ValidationMessageKey, string>> = { en, lo };
const LABELS: Record<Locale, Record<ValidationLabelKey, string>> = {
    en: enLabels,
    lo: loLabels,
};

const interpolate = (template: string, params?: Params): string => {
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in params ? String(params[name]) : match
    );
};

export const getValidationMessage = (
    locale: Locale | undefined,
    key: ValidationMessageKey,
    params?: Params
): string => {
    const table = MESSAGES[locale ?? DEFAULT_LOCALE] ?? MESSAGES[DEFAULT_LOCALE];
    return interpolate(table[key], params);
};

export const getValidationLabel = (
    locale: Locale | undefined,
    key: ValidationLabelKey
): string => {
    const table = LABELS[locale ?? DEFAULT_LOCALE] ?? LABELS[DEFAULT_LOCALE];
    return table[key];
};