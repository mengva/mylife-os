import { GlobalSecureFileUploadServices } from "./util.secureFile";
import { ErrorHandler } from "./util.handleError";
import { FileDto } from "../../../apps/mylife-os-server/src/interfaces/interface.constants";
import { VALIDATE_MAX_FILE_SIZE_NUMBER } from "../schema/schema.variables";

interface UploadFileDto {
    message: string;
    file: FileDto | undefined;
    error: boolean;
}

interface UploadFilesDto {
    message: string;
    files: FileDto[];
    error: boolean;
}

/** e.g. 10485760 -> "10MB" (derived from the constant, so the message never goes stale) */
const MAX_FILE_SIZE_LABEL = `${Math.round((VALIDATE_MAX_FILE_SIZE_NUMBER / (1024 * 1024)) * 10) / 10}MB`;

export class ClientUploadFileServices {
    /** Read a browser File and convert it to FileDto (base64 data URL). */
    public static readFileAsDataUrl(file: File): Promise<FileDto> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => {
                if (typeof reader.result === "string" && reader.result) {
                    resolve({
                        fileData: reader.result,
                        fileName: file.name,
                        fileType: file.type,
                        size: file.size,
                    } as FileDto);
                } else {
                    reject(new Error(`Failed to read file: ${file.name}`));
                }
            };

            reader.onerror = () =>
                reject(reader.error ?? new Error(`Failed to read file: ${file.name}`));

            reader.readAsDataURL(file);
        });
    }

    /** @deprecated use readFileAsDataUrl (this function only reads, it does not upload) */
    public static uploadFileFunc(file: File): Promise<FileDto> {
        return ClientUploadFileServices.readFileAsDataUrl(file);
    }

    /** Check size + convert + validate one file. Never throws, always returns a result. */
    public static async uploadFile(file: File | null | undefined): Promise<UploadFileDto> {
        if (!file) {
            return { message: "File is required", file: undefined, error: true };
        }

        if (file.size > VALIDATE_MAX_FILE_SIZE_NUMBER) {
            return {
                message: `Can't upload file larger than ${MAX_FILE_SIZE_LABEL}`,
                file: undefined,
                error: true,
            };
        }

        try {
            // read the file only once
            const resultFile = await ClientUploadFileServices.readFileAsDataUrl(file);

            const validation = GlobalSecureFileUploadServices.validationFile(resultFile);
            if (!validation.valid) {
                return {
                    message: validation.error || "Invalid file format",
                    file: undefined,
                    error: true,
                };
            }

            return { message: "", file: resultFile, error: false };
        } catch (error) {
            return {
                message: ErrorHandler.getErrorMessage(error),
                file: undefined,
                error: true,
            };
        }
    }

    /** Check size + convert + validate many files. Never throws, always returns a result. */
    public static async uploadFiles(files: File[] | null | undefined): Promise<UploadFilesDto> {
        if (!files?.length) {
            return { message: "Files are required", files: [], error: true };
        }

        // reject oversize files with a clear message (do not silently drop them)
        const oversizeFiles = files.filter((file) => file.size > VALIDATE_MAX_FILE_SIZE_NUMBER);
        if (oversizeFiles.length) {
            return {
                message: `File size must not exceed ${MAX_FILE_SIZE_LABEL}: ${oversizeFiles
                    .map((file) => file.name)
                    .join(", ")}`,
                files: [],
                error: true,
            };
        }

        try {
            // convert files
            const resultFiles = await Promise.all(
                files.map((file) => ClientUploadFileServices.readFileAsDataUrl(file)),
            );

            // validate files
            const errorMessage = await GlobalSecureFileUploadServices.validationFiles(resultFiles);
            if (errorMessage) {
                return {
                    message: errorMessage || "Invalid file format",
                    files: [],
                    error: true,
                };
            }

            return { message: "", files: resultFiles, error: false };
        } catch (error) {
            return {
                message: ErrorHandler.getErrorMessage(error),
                files: [],
                error: true,
            };
        }
    }
}