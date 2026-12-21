import { z } from "zod";
import type { Locale } from "../../locale/common/common.locale.type";
import { getFileValidationMessage } from "../../locale/common/common.locale.file";
import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE } from "./common.constants";
import { isValidMagicBytes } from "./common.variables";

const MAX_FILE_SIZE_MB = Number(MAX_FILE_SIZE) / (1024 * 1024);

// Matches data:<mime-type>;base64,<payload>
const base64DataUriRegex =
    /^data:([a-zA-Z0-9!#$&^_.+-]+\/[a-zA-Z0-9!#$&^_.+-]+);base64,([A-Za-z0-9+/=\s]+)$/;

const extractDataUriMimeType = (dataUri: string): string | null => {
    const match = dataUri.match(base64DataUriRegex);
    return match && match[1] ? match[1].toLowerCase() : null;
};

const buildFileValidation = (locale: Locale) => {
    const msg = (
        key: Parameters<typeof getFileValidationMessage>[1],
        params?: Record<string, string | number>
    ) => getFileValidationMessage(locale, key, params);

    // ==========================================
    // 1. REUSABLE FILE SCHEMA
    // ==========================================
    const zodValidationFile = z
        .object({
            // 1. Check Base64 Format & Magic Bytes
            fileData: z
                .string()
                .trim()
                .min(1, msg("fileDataRequired"))
                .regex(base64DataUriRegex, msg("base64Invalid"))
                .refine((val) => isValidMagicBytes(val), {
                    message: msg("magicBytes"),
                }),

            // 2. Check File Name (prevent path traversal, control chars & angle brackets)
            fileName: z
                .string()
                .trim()
                .min(1, msg("fileNameRequired"))
                .max(255, msg("fileNameTooLong"))
                .refine((name) => !/[<>\r\n]/.test(name), {
                    message: msg("fileNameInvalidChars"),
                })
                .refine((name) => !name.includes("..") && !/[\\/]/.test(name), {
                    message: msg("fileNamePath"),
                }),

            // 3. Check Restricted MIME Types
            fileType: z.enum(ALLOWED_FILE_TYPES as never as readonly [string, ...string[]], {
                message: msg("fileTypeInvalid", { types: ALLOWED_FILE_TYPES.join(", ") }),
            }),

            // 4. Check File Size Bounds (0 < Size <= MAX_FILE_SIZE)
            size: z
                .number()
                .gt(0, msg("fileSizeZero"))
                .max(Number(MAX_FILE_SIZE), msg("fileSizeMax", { max: MAX_FILE_SIZE_MB })),
        })
        .refine(
            (data) => {
                const uriMime = extractDataUriMimeType(data.fileData);
                return uriMime === null || uriMime === data.fileType.toLowerCase();
            },
            {
                message: msg("mimeMismatch"),
                path: ["fileType"],
            }
        );

    const zodValidationFiles = z
        .array(zodValidationFile)
        .min(1, msg("filesEmpty"));

    // ==========================================
    // 2. FILTER & SORT SCHEMAS
    // ==========================================
    const zodValidationFilter = z.object({
        page: z.number().int().positive().default(1),
        limit: z.number().int().min(1).max(100).default(20),
    });

    const zodValidationOrderBy = z.enum(["desc", "asc"]).default("desc");

    return {
        zodValidationFile,
        zodValidationFiles,
        zodValidationFilter,
        zodValidationOrderBy,
    };
};

export type FileValidation = ReturnType<typeof buildFileValidation>;

const fileValidationCache = new Map<Locale, FileValidation>();

/** Returns the file/filter schemas for a locale. Built once per locale, then cached. */
export const getFileValidation = (locale?: Locale): FileValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = fileValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildFileValidation(resolved);
        fileValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getFileValidation("en" as Locale);

export const zodValidationFile = defaultSchemas.zodValidationFile;
export const zodValidationFiles = defaultSchemas.zodValidationFiles;
export const zodValidationFilter = defaultSchemas.zodValidationFilter;
export const zodValidationOrderBy = defaultSchemas.zodValidationOrderBy;

export type ZodValidationFile = z.infer<typeof zodValidationFile>;
export type ZodValidationFiles = z.infer<typeof zodValidationFiles>;
export type ZodValidationFilter = z.infer<typeof zodValidationFilter>;
export type ZodValidationOrderBy = z.infer<typeof zodValidationOrderBy>;
