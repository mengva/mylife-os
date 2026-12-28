// Environment values are loaded by each application at its entry point. Keep
// reads below explicit so bundlers such as Next.js can inline them for clients.

// ==========================================
// ENV KEYS (one list per helper)
// ==========================================

/** Read with `requireEnv` as plain strings */
export const STRING_VARS = [
    "PROJECT_NAME",
    "VALIDATE_MAX_FILE_SIZE_STR",
    "CLOUDINARY_FOLDER",
    "CLOUDINARY_IMAGE_RESOURCE_TYPE",
    "CLOUDINARY_DOCUMENT_RESOURCE_TYPE",
] as const;

/** Read with `envNumber` as positive integers (bytes) */
export const NUMBER_VARS = [
    "VALIDATE_MAX_FILE_SIZE_NUMBER",
    "MAX_FILE_SIZE",
] as const;

/** Read with `envList` as comma-separated lists */
export const LIST_VARS = [
    "ALLOWED_IMAGE_FORMATS",
    "ALLOWED_IMAGE_MIME_TYPES",
    "ALLOWED_DOCUMENT_FORMATS",
    "ALLOWED_DOCUMENT_MIME_TYPES",
    "ALLOWED_FILE_FORMATS",
    "ALLOWED_FILE_MIME_TYPES",
    "ALLOWED_FILE_TYPES",
] as const;

/** Read with `envSignatures` as "hex:mime" pairs */
export const SIGNATURE_VARS = [
    "ALLOWED_FILE_SIGNATURES",
] as const;

/** Every key above: the full set of variables this file knows about */
export const ENV_VARS = [
    ...STRING_VARS,
    ...NUMBER_VARS,
    ...LIST_VARS,
    ...SIGNATURE_VARS,
] as const;

// ==========================================
// KEY TYPES
// ==========================================

export type StringEnvKey = (typeof STRING_VARS)[number];
export type NumberEnvKey = (typeof NUMBER_VARS)[number];
export type ListEnvKey = (typeof LIST_VARS)[number];
export type SignatureEnvKey = (typeof SIGNATURE_VARS)[number];
export type EnvKey = (typeof ENV_VARS)[number];

const ENV_VALUES: Record<EnvKey, string | undefined> = {
    PROJECT_NAME: process.env.PROJECT_NAME,
    VALIDATE_MAX_FILE_SIZE_STR: process.env.VALIDATE_MAX_FILE_SIZE_STR,
    CLOUDINARY_FOLDER: process.env.CLOUDINARY_FOLDER,
    CLOUDINARY_IMAGE_RESOURCE_TYPE: process.env.CLOUDINARY_IMAGE_RESOURCE_TYPE,
    CLOUDINARY_DOCUMENT_RESOURCE_TYPE: process.env.CLOUDINARY_DOCUMENT_RESOURCE_TYPE,
    VALIDATE_MAX_FILE_SIZE_NUMBER: process.env.VALIDATE_MAX_FILE_SIZE_NUMBER,
    MAX_FILE_SIZE: process.env.MAX_FILE_SIZE,
    ALLOWED_IMAGE_FORMATS: process.env.ALLOWED_IMAGE_FORMATS,
    ALLOWED_IMAGE_MIME_TYPES: process.env.ALLOWED_IMAGE_MIME_TYPES,
    ALLOWED_DOCUMENT_FORMATS: process.env.ALLOWED_DOCUMENT_FORMATS,
    ALLOWED_DOCUMENT_MIME_TYPES: process.env.ALLOWED_DOCUMENT_MIME_TYPES,
    ALLOWED_FILE_FORMATS: process.env.ALLOWED_FILE_FORMATS,
    ALLOWED_FILE_MIME_TYPES: process.env.ALLOWED_FILE_MIME_TYPES,
    ALLOWED_FILE_TYPES: process.env.ALLOWED_FILE_TYPES,
    ALLOWED_FILE_SIGNATURES: process.env.ALLOWED_FILE_SIGNATURES,
};

// ==========================================
// FUNCTION TYPES
// ==========================================

/** { "25504446": "application/pdf", ... } */
export type FileSignatureMap = Record<string, string>;

export type RequireEnv = (key: EnvKey) => string;
export type EnvNumber = (key: NumberEnvKey) => number;
export type NonEmptyStringList = [string, ...string[]];
export type EnvList = (key: ListEnvKey) => NonEmptyStringList;
export type EnvSignatures = (
    key: SignatureEnvKey,
    allowedTypes: readonly string[],
) => FileSignatureMap;

// ==========================================
// ENV HELPERS
// ==========================================

export const requireEnv: RequireEnv = (key) => {
    const value = ENV_VALUES[key];
    if (!value) {
        throw new Error(`Missing environment variable: ${key}`);
    }
    return value;
};

export const envNumber: EnvNumber = (key) => {
    const value = Number(requireEnv(key));
    if (!Number.isInteger(value) || value <= 0) {
        throw new Error(`Environment variable ${key} must be a positive integer`);
    }
    return value;
};

export const envList: EnvList = (key) => {
    const list = requireEnv(key)
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    if (list.length === 0) {
        throw new Error(`Environment variable ${key} must contain at least one value`);
    }
    return list as NonEmptyStringList;
};

// "hex:mime,hex:mime" -> { hex: mime }
export const envSignatures: EnvSignatures = (key, allowedTypes) => {
    const result: FileSignatureMap = {};

    for (const entry of requireEnv(key).split(",")) {
        const [hex, mime] = entry.trim().split(":");

        if (!hex || !mime || !/^[0-9a-f]+$/i.test(hex)) {
            throw new Error(`Invalid ${key} entry "${entry}". Expected "hex:mime/type"`);
        }
        if (!allowedTypes.includes(mime)) {
            throw new Error(`${key} uses "${mime}", which is not an allowed file type`);
        }

        result[hex.toLowerCase()] = mime;
    }

    return result;
};
