import { FileDto } from "../../../apps/mylife-os-server/src/interfaces/interface.constants";
import { ALLOWED_FILE_SIGNATURES, ALLOWED_IMAGE_FILE_TYPE, VALIDATE_MAX_FILE_SIZE_NUMBER } from "../schema/schema.variables";

export class GlobalSecureFileUploadServices {

    private static readonly IMAGE_FILE_TYPE = ALLOWED_IMAGE_FILE_TYPE; // "image/jpeg, image/png, image/jpg, image/webp"

    private static readonly ALLOWED_FILE_SIGNATURES = ALLOWED_FILE_SIGNATURES;

    public static validationFile(file: FileDto): { valid: boolean; error?: string } {
        if (file.size > VALIDATE_MAX_FILE_SIZE_NUMBER) {
            return { valid: false, error: 'File size exceeds 10MB limit' };
        }
        // ตรวจสอบ file signature
        const base64Data = file.fileData.split(',')[1] || '';
        const buffer = Buffer.from(base64Data, 'base64');
        const signature = buffer.toString('hex', 0, 8).toLowerCase();
        let isValidImage = false;
        for (const [sig, type] of Object.entries(this.ALLOWED_FILE_SIGNATURES)) {
            if (signature.startsWith(sig)) {
                isValidImage = true;
                break;
            }
        }
        if (!isValidImage) {
            return { valid: false, error: 'Invalid file type' };
        }
        return { valid: true };
    }

    public static async validationFiles(files: FileDto[]): Promise<string | undefined> {
        const valids = await Promise.all(
            files.map(file => this.validationFile(file))
        )
        const errorMessage = valids.find(v => v.valid === false)?.error;
        return errorMessage;
    }

}