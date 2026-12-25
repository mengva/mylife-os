import { envList, envNumber, envSignatures, requireEnv } from "../../env/env";

// ==========================================
// VALIDATION & REGEX RULES
// ==========================================

// Disallow HTML angle brackets in text inputs
export const FORBIDDEN_HTML_REGEX = /[<>]/;

// Disallow links (http://, https://, www.) in text inputs
export const FORBIDDEN_LINK_REGEX = /(?:https?:\/\/|www\.)\S+/i;

// Email regex (case-insensitive)
export const VALIDATION_EMAIL_REGEX =
    /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

// ==========================================
// FILE SIZE
// ==========================================

export const VALIDATE_MAX_FILE_SIZE_STR = requireEnv("VALIDATE_MAX_FILE_SIZE_STR"); // "10MB"
export const VALIDATE_MAX_FILE_SIZE_NUMBER = envNumber("VALIDATE_MAX_FILE_SIZE_NUMBER"); // bytes
export const MAX_FILE_SIZE = envNumber("MAX_FILE_SIZE"); // bytes

// ==========================================
// IMAGE FILES (jpg, jpeg, png, webp)
// ==========================================

export const ALLOWED_IMAGE_FORMATS: string[] = envList("ALLOWED_IMAGE_FORMATS");
export const ALLOWED_IMAGE_MIME_TYPES: string[] = envList("ALLOWED_IMAGE_MIME_TYPES");
export const ALLOWED_IMAGE_FILE_TYPE = ALLOWED_IMAGE_MIME_TYPES.join(", ");

// ==========================================
// DOCUMENT FILES (pdf, doc, docx)
// ==========================================

export const ALLOWED_DOCUMENT_FORMATS: string[] = envList("ALLOWED_DOCUMENT_FORMATS");
export const ALLOWED_DOCUMENT_MIME_TYPES: string[] = envList("ALLOWED_DOCUMENT_MIME_TYPES");
export const ALLOWED_DOCUMENT_FILE_TYPE = ALLOWED_DOCUMENT_MIME_TYPES.join(", ");

// ==========================================
// ALL ALLOWED FILES (images + documents)
// ==========================================

export const ALLOWED_FILE_FORMATS: string[] = envList("ALLOWED_FILE_FORMATS");
export const ALLOWED_FILE_MIME_TYPES: string[] = envList("ALLOWED_FILE_MIME_TYPES");
export const ALLOWED_FILE_TYPE = ALLOWED_FILE_MIME_TYPES.join(", ");

// Types accepted by the magic-bytes check (isValidMagicBytes)
export const ALLOWED_FILE_TYPES: string[] = envList("ALLOWED_FILE_TYPES");

export type AllowedFileType = string;

// ==========================================
// FILE SIGNATURES CONFIG
// ==========================================

export const ALLOWED_FILE_SIGNATURES: Record<string, AllowedFileType> = envSignatures(
    "ALLOWED_FILE_SIGNATURES",
    ALLOWED_FILE_TYPES,
);

// ==========================================
// CLOUDINARY & PROJECT
// ==========================================

export const CLOUDINARY_FOLDER = requireEnv("CLOUDINARY_FOLDER");
export const CLOUDINARY_IMAGE_RESOURCE_TYPE = requireEnv("CLOUDINARY_IMAGE_RESOURCE_TYPE");
export const CLOUDINARY_DOCUMENT_RESOURCE_TYPE = requireEnv("CLOUDINARY_DOCUMENT_RESOURCE_TYPE");
export const PROJECT_NAME = requireEnv("PROJECT_NAME");

// ==========================================
// API
// ==========================================

// Most procedures in one tRPC batch. The rate limit counts requests, so without a cap one
// request could run hundreds of procedures. The web client splits a bigger batch by itself.
export const TRPC_MAX_BATCH_SIZE = 10;

// ==========================================
// DATE
// ==========================================

// UTC+14 is the furthest-ahead timezone, so a user's local "today"
// is never rejected as "in the future" just because UTC is still yesterday.
export const MAX_TZ_OFFSET_MS = 14 * 60 * 60 * 1000;
