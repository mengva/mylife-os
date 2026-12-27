import type { Locale } from "./common.locale.type";
import { createMessageGetter } from "./common.locale.constants";

// File upload validation messages (en + lo + th + zh). Used by schema/common/common.validate.ts.
const en = {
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

export type FileValidationMessageKey = keyof typeof en;

const lo: Record<FileValidationMessageKey, string> = {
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

const th: Record<FileValidationMessageKey, string> = {
    fileDataRequired: "ต้องมีข้อมูลไฟล์",
    base64Invalid: "รูปแบบ Base64 Data URI ไม่ถูกต้อง",
    magicBytes: "แจ้งเตือนความปลอดภัย: ส่วนหัวของไฟล์ไม่ตรงกับลายเซ็นไฟล์ที่ถูกต้อง",
    fileNameRequired: "ต้องมีชื่อไฟล์",
    fileNameTooLong: "ชื่อไฟล์ยาวเกินไป",
    fileNameInvalidChars: "ชื่อไฟล์มีอักขระที่ไม่อนุญาต",
    fileNamePath: "ชื่อไฟล์ต้องไม่มีตัวคั่นเส้นทางหรือ '..'",
    fileTypeInvalid: "ประเภทไฟล์ไม่ถูกต้อง อนุญาตเฉพาะ: {types}",
    fileSizeZero: "ขนาดไฟล์ต้องมากกว่า 0 ไบต์",
    fileSizeMax: "ขนาดไฟล์ต้องไม่เกิน {max}MB",
    mimeMismatch: "ประเภท MIME ของข้อมูลไฟล์ไม่ตรงกับ fileType",
    filesEmpty: "ไฟล์เอกสารต้องไม่ว่างเปล่า",
};

const zh: Record<FileValidationMessageKey, string> = {
    fileDataRequired: "缺少文件数据",
    base64Invalid: "Base64 Data URI 格式不正确",
    magicBytes: "安全警告：文件头与有效的文件签名不符。",
    fileNameRequired: "缺少文件名",
    fileNameTooLong: "文件名过长",
    fileNameInvalidChars: "文件名包含不允许的字符。",
    fileNamePath: "文件名不能包含路径分隔符或 '..'。",
    fileTypeInvalid: "文件类型无效。允许的类型：{types}",
    fileSizeZero: "文件大小必须大于 0 字节",
    fileSizeMax: "文件大小不能超过 {max}MB",
    mimeMismatch: "文件数据的 MIME 类型与 fileType 不符。",
    filesEmpty: "文档文件不能为空",
};

export const getFileValidationMessage = createMessageGetter<FileValidationMessageKey>(
    { en, lo, th, zh } satisfies Record<Locale, Record<FileValidationMessageKey, string>>
);
