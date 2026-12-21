import { ErrorHandler } from "./util.handleError";
import { FileDto } from "../../../apps/mylife-os-server/src/interfaces/interface.constants";
import { VALIDATE_MAX_FILE_SIZE_NUMBER } from "../schema/common/common.constants";
import { SecureFileUploadHelper } from "./util.secureFile";

export interface UploadFileResult {
    message: string;
    file: FileDto | undefined;
    error: boolean;
}

export interface UploadFilesResult {
    message: string;
    files: FileDto[];
    error: boolean;
}

const BYTES_PER_MB = 1024 * 1024;
const MAX_FILE_SIZE_LABEL = `${Math.round((VALIDATE_MAX_FILE_SIZE_NUMBER / BYTES_PER_MB) * 10) / 10}MB`;

const fileOk = (file: FileDto): UploadFileResult => ({
    message: "",
    file,
    error: false,
});

const fileFail = (message: string): UploadFileResult => ({
    message,
    file: undefined,
    error: true,
});

const filesOk = (files: FileDto[]): UploadFilesResult => ({
    message: "",
    files,
    error: false,
});

const filesFail = (message: string): UploadFilesResult => ({
    message,
    files: [],
    error: true,
});

export class ClientUploadFileHelper {
    public static readFileAsDataUrl(file: File): Promise<FileDto> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            const fallbackError = new Error(`Failed to read file: ${file.name}`);

            reader.onload = () => {
                if (typeof reader.result !== "string" || !reader.result) {
                    reject(fallbackError);
                    return;
                }

                resolve({
                    fileData: reader.result,
                    fileName: file.name,
                    fileType: file.type,
                    size: file.size,
                } as FileDto);
            };

            reader.onerror = () => reject(reader.error ?? fallbackError);
            reader.readAsDataURL(file);
        });
    }

    private static getOversizeFiles(files: File[]): File[] {
        return files.filter((file) => file.size > VALIDATE_MAX_FILE_SIZE_NUMBER);
    }

    /** Validates size, converts to Data URL, and runs security checks without throwing. */
    public static async uploadFile(file: File | null | undefined): Promise<UploadFileResult> {
        if (!file) {
            return fileFail("File is required");
        }

        if (this.getOversizeFiles([file]).length > 0) {
            return fileFail(`Can't upload file larger than ${MAX_FILE_SIZE_LABEL}`);
        }

        try {
            const resultFile = await this.readFileAsDataUrl(file);
            const validation = SecureFileUploadHelper.validationFile(resultFile);

            if (!validation.valid) {
                return fileFail(validation.error || "Invalid file format");
            }

            return fileOk(resultFile);
        } catch (error) {
            return fileFail(ErrorHandler.getErrorMessage(error));
        }
    }

    /** Validates size, converts to Data URLs, and runs batch security checks without throwing. */
    public static async uploadFiles(files: File[] | null | undefined): Promise<UploadFilesResult> {
        if (!files?.length) {
            return filesFail("Files are required");
        }

        const oversizeFiles = this.getOversizeFiles(files);
        if (oversizeFiles.length > 0) {
            const names = oversizeFiles.map((file) => file.name).join(", ");
            return filesFail(`File size must not exceed ${MAX_FILE_SIZE_LABEL}: ${names}`);
        }

        try {
            const resultFiles = await Promise.all(
                files.map((file) => this.readFileAsDataUrl(file)),
            );

            const errorMessage = await SecureFileUploadHelper.validationFiles(resultFiles);
            if (errorMessage) {
                return filesFail(errorMessage);
            }

            return filesOk(resultFiles);
        } catch (error) {
            return filesFail(ErrorHandler.getErrorMessage(error));
        }
    }
}