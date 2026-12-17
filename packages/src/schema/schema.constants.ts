import { z } from "zod";
import { getValidationMessage } from "../locale/locale.variable";
import type { Locale } from "../locale/locale.type";
import { envList, envNumber, envSignatures, requireEnv } from "../env/env";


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
                bytes[8] as number,
                bytes[9] as number,
                bytes[10] as number,
                bytes[11] as number
            );
            return riffSubType === "WEBP";
        }

        return ALLOWED_FILE_TYPES.includes(detectedType);
    } catch {
        return false;
    }
};