import crypto from 'node:crypto';
import { env } from '@/server/config/config.env';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import { AppError } from './util.errors';
import { tRPCErrorHelper } from './util.handleTRPCError';
import { FileDto } from '../interfaces/interface.constants';
import { SecureFileUploadHelper } from '@workspace/shared/utils/util.secureFile';

cloudinary.config({
    cloud_name: env('CLOUDINARY_NAME'),
    api_key: env('CLOUDINARY_API_KEY'),
    api_secret: env('CLOUDINARY_SECRET'),
    secure: true,
});

// ==========================================
// CONSTANTS
// ==========================================

const CLOUDINARY_FOLDER = env("CLOUDINARY_FOLDER");
const IMAGE_FORMATS = env('ALLOWED_IMAGE_FORMATS').split(',');
const DOCUMENT_FORMATS = env("ALLOWED_DOCUMENT_FORMATS").split(",");

// ==========================================
// TYPES
// ==========================================

export type CloudinaryResourceType = 'image' | 'raw';

export interface UploadedFileDto {
    imageUrl: string;
    size: number;
    type: string;
    width: number;
    height: number;
    cloudinaryId: string;
}

/** @deprecated use UploadedFileDto */
export type ResponseFileDto = UploadedFileDto;

type UploadHandler = (file: FileDto) => Promise<UploadApiResponse>;

// ==========================================
// HELPERS
// ==========================================

/** Split "my.report.final.pdf" into { name: "my.report.final", ext: "pdf" } */
const splitFileName = (fileName: string) => {
    const dotIndex = fileName.lastIndexOf('.');
    if (dotIndex <= 0) return { name: fileName, ext: '' };
    return {
        name: fileName.slice(0, dotIndex),
        ext: fileName.slice(dotIndex + 1).toLowerCase(),
    };
};

/** Safe + unique public_id (no spaces/special chars, no collision in Promise.all) */
const buildPublicId = (fileName: string, keepExtension = false) => {
    const { name, ext } = splitFileName(fileName);
    const safeName =
        name
            .normalize('NFKD')
            .replace(/[^a-zA-Z0-9_-]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 50) || 'file';
    const unique = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const base = `${unique}-${safeName}`;
    // raw files need the extension inside public_id, otherwise the URL has no extension
    return keepExtension && ext ? `${base}.${ext}` : base;
};

// ==========================================
// SERVICE
// ==========================================

export class SecureBackendFileUploadHelper {
    // ---------- core (private) ----------

    /** Validate the file -> upload with the given handler -> map the response */
    private static async validateAndUpload(
        file: FileDto,
        uploadHandler: UploadHandler,
    ): Promise<UploadedFileDto> {
        try {
            const validation = SecureFileUploadHelper.validationFile(file);
            if (!validation.valid) {
                throw new AppError(validation.error ?? 'Invalid file', 'BAD_REQUEST');
            }

            const result = await uploadHandler(file);
            if (!result) throw new Error('Failed to upload file');

            return {
                imageUrl: result.secure_url,
                size: Number(result.bytes),
                type: result.resource_type,
                width: Number(result.width ?? 0),
                height: Number(result.height ?? 0),
                cloudinaryId: result.public_id,
            };
        } catch (error: any) {
            throw tRPCErrorHelper.tRPCError(error);
        }
    }

    private static uploadImageToCloudinary: UploadHandler = (file) =>
        cloudinary.uploader.upload(file.fileData, {
            folder: CLOUDINARY_FOLDER,
            public_id: buildPublicId(file.fileName),
            resource_type: 'image',
            allowed_formats: IMAGE_FORMATS,
            quality: 'auto',
            flags: 'sanitize', // Cloudinary sanitization
        });

    private static uploadDocumentToCloudinary: UploadHandler = (file) =>
        cloudinary.uploader.upload(file.fileData, {
            folder: CLOUDINARY_FOLDER,
            public_id: buildPublicId(file.fileName, true),
            resource_type: 'raw',
            allowed_formats: DOCUMENT_FORMATS,
        });

    // ---------- images ----------

    /** Upload one image (jpg, jpeg, png, webp). Returns undefined if no file. */
    public static async uploadImage(file?: FileDto): Promise<UploadedFileDto | undefined> {
        if (!file) return undefined;
        return SecureBackendFileUploadHelper.validateAndUpload(
            file,
            SecureBackendFileUploadHelper.uploadImageToCloudinary,
        );
    }

    /** Upload many images in parallel. Returns [] if no files. */
    public static async uploadImages(files: FileDto[] = []): Promise<UploadedFileDto[]> {
        if (!files.length) return [];
        return Promise.all(files.map((file) => SecureBackendFileUploadHelper.uploadImage(file) as Promise<UploadedFileDto>));
    }

    // ---------- documents (pdf, doc, docx) ----------

    /** Upload one document (pdf, doc, docx). Returns undefined if no file. */
    public static async uploadDocument(file?: FileDto): Promise<UploadedFileDto | undefined> {
        if (!file) return undefined;
        return SecureBackendFileUploadHelper.validateAndUpload(
            file,
            SecureBackendFileUploadHelper.uploadDocumentToCloudinary,
        );
    }

    /** Upload many documents in parallel. Returns [] if no files. */
    public static async uploadDocuments(files: FileDto[] = []): Promise<UploadedFileDto[]> {
        if (!files.length) return [];
        return Promise.all(files.map((file) => SecureBackendFileUploadHelper.uploadDocument(file) as Promise<UploadedFileDto>));
    }

    // ---------- delete ----------

    /** Delete a file from Cloudinary. Use resourceType 'raw' for documents. */
    public static async deleteFile(
        cloudinaryId: string,
        resourceType: CloudinaryResourceType = 'image',
    ) {
        try {
            return await cloudinary.uploader.destroy(cloudinaryId, {
                resource_type: resourceType,
            });
        } catch (error: any) {
            throw tRPCErrorHelper.tRPCError(error);
        }
    }

    /** Delete many files in parallel. */
    public static async deleteFiles(
        cloudinaryIds: string[] = [],
        resourceType: CloudinaryResourceType = 'image',
    ) {
        if (!cloudinaryIds.length) return [];
        return Promise.all(
            cloudinaryIds.map((id) => SecureBackendFileUploadHelper.deleteFile(id, resourceType)),
        );
    }
}