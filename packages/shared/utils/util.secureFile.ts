import { ALLOWED_FILE_SIGNATURES, VALIDATE_MAX_FILE_SIZE_NUMBER } from "../schema/common/common.constants";

/** A file sent to the API as a base64 data URI (checked by zodValidationFile). */
export interface FileDto {
    fileData: string; // base64 string
    fileName: string;
    fileType: string;
    size: number; // in bytes
}

export interface FileValidationResult {
    valid: boolean;
    error?: string;
}

const BYTES_PER_MB = 1024 * 1024;
const MAX_FILE_SIZE_LABEL = `${Math.round((VALIDATE_MAX_FILE_SIZE_NUMBER / BYTES_PER_MB) * 10) / 10}MB`;

export class SecureFileUploadHelper {
    private static getSignatureHex(fileData: string): string {
        const base64Data = fileData.split(",")[1] ?? "";
        const buffer = Buffer.from(base64Data, "base64");
        return buffer.toString("hex", 0, 8).toLowerCase();
    }

    private static hasAllowedSignature(signature: string): boolean {
        return Object.keys(ALLOWED_FILE_SIGNATURES).some((allowedSig) =>
            signature.startsWith(allowedSig.toLowerCase()),
        );
    }

    public static validationFile(file: FileDto): FileValidationResult {
        if (file.size > VALIDATE_MAX_FILE_SIZE_NUMBER) {
            return { valid: false, error: `File size exceeds ${MAX_FILE_SIZE_LABEL} limit` };
        }

        const signature = this.getSignatureHex(file.fileData);
        if (!this.hasAllowedSignature(signature)) {
            return { valid: false, error: "Invalid file type" };
        }

        return { valid: true };
    }

    public static validationFiles(files: FileDto[]): string | undefined {
        return files.map((file) => this.validationFile(file)).find((result) => !result.valid)?.error;
    }
}