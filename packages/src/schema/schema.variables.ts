import { z } from "zod";
import { Locale } from "../../../apps/mylife-os-server/src/server/trpc/trpc.context";
import { getValidationMessage } from "../locales/schema/locale.schema.variable";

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

export const VALIDATE_MAX_FILE_SIZE_STR = "10MB";
export const VALIDATE_MAX_FILE_SIZE_NUMBER = 10 * 1024 * 1024; // 10MB (bytes)
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB (bytes)

// ==========================================
// IMAGE FILES (jpg, jpeg, png, webp)
// ==========================================

export const ALLOWED_IMAGE_FORMATS: string[] = ["jpg", "jpeg", "png", "webp"];
export const ALLOWED_IMAGE_MIME_TYPES: string[] = [
    "image/jpeg",
    "image/png",
    "image/jpg",
    "image/webp",
];
export const ALLOWED_IMAGE_FILE_TYPE = ALLOWED_IMAGE_MIME_TYPES.join(", ");

// ==========================================
// DOCUMENT FILES (pdf, doc, docx)
// ==========================================

export const ALLOWED_DOCUMENT_FORMATS: string[] = ["pdf", "doc", "docx"];
export const ALLOWED_DOCUMENT_MIME_TYPES: string[] = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
export const ALLOWED_DOCUMENT_FILE_TYPE =
    ALLOWED_DOCUMENT_MIME_TYPES.join(", ");

// ==========================================
// ALL ALLOWED FILES (images + documents)
// ==========================================

export const ALLOWED_FILE_FORMATS: string[] = [
    ...ALLOWED_IMAGE_FORMATS,
    ...ALLOWED_DOCUMENT_FORMATS,
];
export const ALLOWED_FILE_MIME_TYPES: string[] = [
    ...ALLOWED_IMAGE_MIME_TYPES,
    ...ALLOWED_DOCUMENT_MIME_TYPES,
];
export const ALLOWED_FILE_TYPE = ALLOWED_FILE_MIME_TYPES.join(", ");

export const ALLOWED_FILE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "application/pdf",
] as const;

export type AllowedFileType = (typeof ALLOWED_FILE_TYPES)[number];

// ==========================================
// FILE SIGNATURES CONFIG
// ==========================================

export const ALLOWED_FILE_SIGNATURES: Record<string, AllowedFileType> = {
    "25504446": "application/pdf", // %PDF
    "ffd8ff": "image/jpeg", // JPEG
    "89504e47": "image/png", // PNG
    "47494638": "image/gif", // GIF87a / GIF89a
    "52494646": "image/webp", // RIFF (verified as WEBP below)
};

// ==========================================
// CLOUDINARY & PROJECT
// ==========================================

export const CLOUDINARY_FOLDER = "mylife-OS";
export const CLOUDINARY_IMAGE_RESOURCE_TYPE = "image";
export const CLOUDINARY_DOCUMENT_RESOURCE_TYPE = "raw";
export const PROJECT_NAME = "mylife-OS";

// ==========================================
// HELPERS
// ==========================================

export const zodSanitizeInput =
    (inputName: string, locale?: Locale) =>
        <T extends z.ZodType<string>>(schema: T) =>
            schema
                .refine((val) => !FORBIDDEN_HTML_REGEX.test(val), {
                    message: getValidationMessage(locale, "noHtmlTags", { label: inputName }),
                })
                .refine((val) => !FORBIDDEN_LINK_REGEX.test(val), {
                    message: getValidationMessage(locale, "noHtmlTags", { label: inputName }),
                });

const decodeBase64PrefixToBytes = (
    base64Str: string,
    byteCount: number
): Uint8Array | null => {
    const cleanBase64 = base64Str.replace(/\s+/g, "");
    if (!cleanBase64) return null;

    if (typeof Buffer !== "undefined") {
        const buf = Buffer.from(cleanBase64.slice(0, 64), "base64");
        return new Uint8Array(buf.subarray(0, byteCount));
    }

    if (typeof atob === "function") {
        const binary = atob(cleanBase64.slice(0, 64));
        const len = Math.min(binary.length, byteCount);
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
    }

    return null;
};

const bytesToHex = (bytes: Uint8Array): string =>
    Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
        .toLowerCase();

export const isValidMagicBytes = (base64DataUri: string): boolean => {
    try {
        const base64Part = base64DataUri.includes(",")
            ? base64DataUri.split(",")[1]
            : base64DataUri;

        const bytes = base64Part ? decodeBase64PrefixToBytes(base64Part, 12) : null;
        if (!bytes || bytes.length < 3) return false;

        const hexHeader = bytesToHex(bytes);

        const matchedSignature = Object.entries(ALLOWED_FILE_SIGNATURES).find(
            ([signature]) => hexHeader.startsWith(signature.toLowerCase())
        );

        if (!matchedSignature) return false;

        const [, detectedType] = matchedSignature;

        // Extra check for RIFF containers: ensure bytes 8..11 spell "WEBP"
        if (detectedType === "image/webp") {
            if (bytes.length < 12) return false;
            const riffSubType = String.fromCharCode(
                bytes[8],
                bytes[9],
                bytes[10],
                bytes[11]
            );
            return riffSubType === "WEBP";
        }

        return ALLOWED_FILE_TYPES.includes(detectedType);
    } catch {
        return false;
    }
};