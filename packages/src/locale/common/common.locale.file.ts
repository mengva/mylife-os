import type { Locale } from "./common.locale.type";
import { createMessageGetter } from "./common.locale.constants";

// File upload validation messages (en + lo). Used by schema/common/common.validate.ts.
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

export const getFileValidationMessage = createMessageGetter<FileValidationMessageKey>(
    { en, lo } satisfies Record<Locale, Record<FileValidationMessageKey, string>>
);
