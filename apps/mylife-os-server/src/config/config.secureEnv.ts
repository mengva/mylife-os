import * as dotenv from "dotenv";
import * as path from "node:path";

// ==========================================
// Load .env
// Works whether the process starts from `packages/` or from the monorepo root.
// dotenv never overrides variables that are already set, so loading
// several candidates is safe. Set ENV_FILE to force a specific path.
// ==========================================

const envCandidates = [
    process.env.ENV_FILE,
    path.resolve(__dirname, "..", "..", ".env"),
    path.resolve(__dirname, "..", "..", "..", "..", "packages/.env"),
].filter((p): p is string => Boolean(p));

for (const envPath of envCandidates) {
    dotenv.config({ path: envPath });
}

// ==========================================
// Variable definitions (single source of truth)
// ==========================================

const REQUIRED_VARS = [
    // app / server
    "NODE_ENV",
    "PORT",
    "PROJECT_NAME",
    "API_ORIGIN",
    "CORS_ORIGIN",
    "TRUST_PROXY",
    // database
    "DATABASE_URL",
    // auth
    "ALGORITHM",
    "ACCESS_TOKEN_EXPIRES_IN",
    "USER_SECRET",
    "SESSION_SECRET",
    // supabase
    "SUPABASE_URL",
    "SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SECRET_KEY",
    "SUPABASE_JWKS_URL",
    // upstash
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    // uploadthing
    "UPLOADTHING_TOKEN",
    "UPLOADTHING_SECRET",
    "UPLOADTHING_APP_ID",
    // email
    "RESEND_API_KEY",
    "EMAIL_ADDRESS",
    "EMAIL_PASSWORD",
    "EMAIL",
    "PASSWORD",
    // cloudinary
    "CLOUDINARY_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_SECRET",
    "CLOUDINARY_URL",
    "CLOUDINARY_FOLDER",
    "CLOUDINARY_IMAGE_RESOURCE_TYPE",
    "CLOUDINARY_DOCUMENT_RESOURCE_TYPE",
    // file size
    "VALIDATE_MAX_FILE_SIZE_STR",
    "VALIDATE_MAX_FILE_SIZE_NUMBER",
    "MAX_FILE_SIZE",
    // image files
    "ALLOWED_IMAGE_FORMATS",
    "ALLOWED_IMAGE_MIME_TYPES",
    // document files
    "ALLOWED_DOCUMENT_FORMATS",
    "ALLOWED_DOCUMENT_MIME_TYPES",
    // all files
    "ALLOWED_FILE_FORMATS",
    "ALLOWED_FILE_MIME_TYPES",
    "ALLOWED_FILE_TYPES",
    // signatures
    "ALLOWED_FILE_SIGNATURES",
] as const;

const SECRET_VARS = ["USER_SECRET", "SESSION_SECRET"] as const;

const NUMBER_VARS = [
    "PORT",
    "VALIDATE_MAX_FILE_SIZE_NUMBER",
    "MAX_FILE_SIZE",
] as const;

const LIST_VARS = [
    "CORS_ORIGIN",
    "ALLOWED_IMAGE_FORMATS",
    "ALLOWED_IMAGE_MIME_TYPES",
    "ALLOWED_DOCUMENT_FORMATS",
    "ALLOWED_DOCUMENT_MIME_TYPES",
    "ALLOWED_FILE_FORMATS",
    "ALLOWED_FILE_MIME_TYPES",
    "ALLOWED_FILE_TYPES",
] as const;

const URL_VARS = [
    "DATABASE_URL",
    "API_ORIGIN",
    "SUPABASE_URL",
    "SUPABASE_JWKS_URL",
    "UPSTASH_REDIS_REST_URL",
] as const;

const NODE_ENVS = ["development", "production", "test"] as const;

/** Optional "true" / "false" switches. Unset means the default given to getBoolean. */
const OPTIONAL_BOOLEAN_VARS = [
    // Self-registration on /register. false = only admins can add accounts.
    "PUBLIC_REGISTRATION",
] as const;

export type EnvOptionalBooleanKey = (typeof OPTIONAL_BOOLEAN_VARS)[number];

/** How the client IP is read when the server sits behind a reverse proxy (TRUST_PROXY). */
export type TrustProxySetting =
    | { mode: "none" }
    | { mode: "cloudflare" }
    | { mode: "hops"; hops: number };

const TRUST_PROXY_MAX_HOPS = 10;

/**
 * TRUST_PROXY values:
 * - `false` or `0`: no proxy. The TCP peer address is the client.
 * - `1`..`10`: that many proxies append to X-Forwarded-For (nginx, Render, Railway,
 *   a load balancer). `true` means `1`.
 * - `cloudflare`: use CF-Connecting-IP. Only safe when the server accepts traffic from
 *   Cloudflare alone, otherwise anyone can send that header.
 * Returns null for any other value.
 */
export const parseTrustProxy = (raw: string | undefined): TrustProxySetting | null => {
    const value = (raw ?? "").trim().toLowerCase();
    if (value === "false" || value === "0") return { mode: "none" };
    if (value === "true") return { mode: "hops", hops: 1 };
    if (value === "cloudflare") return { mode: "cloudflare" };
    if (/^\d+$/.test(value)) {
        const hops = Number(value);
        if (hops >= 1 && hops <= TRUST_PROXY_MAX_HOPS) return { mode: "hops", hops };
    }
    return null;
};

// e.g. "30d", "15m", "3600" (jsonwebtoken / ms style)
const EXPIRES_IN_REGEX = /^\d+\s*(ms|s|m|h|d|w|y)?$/i;

const PLACEHOLDER_MARKER = "CHANGE_ME";

/** Production browser/API origins must not permit clear-text credentials or cookies. */
export const assertProductionHttpsUrl = (key: string, value: string): void => {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") {
        throw new Error(`${key} must use https in production`);
    }
};

export type EnvDto = (typeof REQUIRED_VARS)[number];
export type EnvNumberKey = (typeof NUMBER_VARS)[number];
export type EnvListKey = (typeof LIST_VARS)[number];

export type FileConfig = {
    maxFileSizeStr: string;
    maxFileSizeNumber: number;
    maxFileSize: number;
    allowedImageFormats: string[];
    allowedImageMimeTypes: string[];
    allowedDocumentFormats: string[];
    allowedDocumentMimeTypes: string[];
    allowedFileFormats: string[];
    allowedFileMimeTypes: string[];
    allowedFileTypes: string[];
    allowedFileSignatures: Record<string, string>;
    cloudinaryFolder: string;
    cloudinaryImageResourceType: string;
    cloudinaryDocumentResourceType: string;
    projectName: string;
};

// ==========================================
// SecureEnv
// ==========================================

export class SecureEnv {
    public static validate(): void {
        // 1. Missing variables
        const missing = REQUIRED_VARS.filter((name) => !process.env[name]);
        if (missing.length > 0) {
            throw new Error(
                `Missing required environment variables: ${missing.join(", ")}\n` +
                "Please check your .env file",
            );
        }

        // 2. NODE_ENV must be a known value
        const nodeEnv = this.get("NODE_ENV") as (typeof NODE_ENVS)[number];
        if (!NODE_ENVS.includes(nodeEnv)) {
            throw new Error(`NODE_ENV must be one of: ${NODE_ENVS.join(", ")}`);
        }

        // 3. Secret strength and uniqueness
        for (const secret of SECRET_VARS) {
            const value = process.env[secret]!;
            if (value.length < 32) {
                throw new Error(`${secret} must be at least 32 characters long`);
            }
        }
        if (process.env.USER_SECRET === process.env.SESSION_SECRET) {
            throw new Error("USER_SECRET and SESSION_SECRET must be different");
        }

        // 4. Numeric variables must be positive integers
        for (const key of NUMBER_VARS) {
            const value = Number(process.env[key]);
            if (!Number.isInteger(value) || value <= 0) {
                throw new Error(`${key} must be a positive integer`);
            }
        }

        // 5. Token lifetime format
        if (!EXPIRES_IN_REGEX.test(this.get("ACCESS_TOKEN_EXPIRES_IN")!)) {
            throw new Error(
                'ACCESS_TOKEN_EXPIRES_IN must look like "30d", "15m", "12h" or a number of seconds',
            );
        }

        // 6. List variables must not be empty
        for (const key of LIST_VARS) {
            if (this.getList(key).length === 0) {
                throw new Error(`${key} must contain at least one value`);
            }
        }

        // 7. URL variables must be valid URLs
        for (const key of URL_VARS) {
            this.assertValidUrl(key, process.env[key]!);
        }
        for (const origin of this.getCorsOrigins()) {
            this.assertValidUrl("CORS_ORIGIN", origin);
        }
        if (this.isProduction()) {
            assertProductionHttpsUrl("API_ORIGIN", this.get("API_ORIGIN"));
            for (const origin of this.getCorsOrigins()) {
                assertProductionHttpsUrl("CORS_ORIGIN", origin);
            }
        }

        // 8. DATABASE_URL: an unencoded "@" in the password breaks many parsers
        const databaseUrlWithoutQuery = this.get("DATABASE_URL")!.split("?")[0] ?? "";
        if (databaseUrlWithoutQuery.split("@").length > 2) {
            throw new Error(
                'DATABASE_URL contains more than one "@". Percent-encode special characters in the password (e.g. "@" -> "%40")',
            );
        }

        // 9. File signatures must be well-formed and use an allowed MIME type
        this.getFileSignatures();

        // 10. Optional switches must be "true" or "false" when set
        for (const key of OPTIONAL_BOOLEAN_VARS) {
            const value = process.env[key]?.trim().toLowerCase();
            if (value && value !== "true" && value !== "false") {
                throw new Error(`${key} must be "true" or "false"`);
            }
        }

        // 11. TRUST_PROXY must say how many proxies to trust
        if (!parseTrustProxy(process.env.TRUST_PROXY)) {
            throw new Error(
                `TRUST_PROXY must be "false", "true", "cloudflare" or the number of proxies (1-${TRUST_PROXY_MAX_HOPS})`,
            );
        }

        // 12. Never boot production with placeholder values
        if (this.isProduction()) {
            const placeholders = REQUIRED_VARS.filter((name) =>
                process.env[name]!.includes(PLACEHOLDER_MARKER),
            );
            if (placeholders.length > 0) {
                throw new Error(
                    `Placeholder values found in production for: ${placeholders.join(", ")}`,
                );
            }
        }
    }

    public static get(key: EnvDto): string {
        const value = process.env[key];
        if (!value) {
            throw new Error(`Environment variable ${key} is not set`);
        }
        return value;
    }

    public static getNumber(key: EnvNumberKey): number {
        const value = Number(this.get(key));
        if (!Number.isInteger(value) || value <= 0) {
            throw new Error(`Environment variable ${key} must be a positive integer`);
        }
        return value;
    }

    /** Optional "true" / "false" switch; `defaultValue` when unset. Read at call time. */
    public static getBoolean(key: EnvOptionalBooleanKey, defaultValue: boolean): boolean {
        const value = process.env[key]?.trim().toLowerCase();
        if (!value) return defaultValue;
        return value === "true";
    }

    public static getList(key: EnvListKey): string[] {
        return this.get(key)
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean);
    }

    /**
     * CORS_ORIGIN as an array, e.g. ["http://localhost:3000", "http://localhost:3001"].
     * Trailing slashes are removed so they match the browser's Origin header.
     */
    public static getCorsOrigins(): string[] {
        return this.getList("CORS_ORIGIN").map((origin) => origin.replace(/\/+$/, ""));
    }

    /**
     * Parses ALLOWED_FILE_SIGNATURES ("hex:mime,hex:mime") into
     * { hex: mime }. Hex keys are lowercased.
     */
    public static getFileSignatures(): Record<string, string> {
        const allowedTypes = this.getList("ALLOWED_FILE_TYPES");
        const result: Record<string, string> = {};

        for (const entry of this.get("ALLOWED_FILE_SIGNATURES").split(",")) {
            const [hex, mime] = entry.trim().split(":");

            if (!hex || !mime || !/^[0-9a-f]+$/i.test(hex)) {
                throw new Error(
                    `Invalid ALLOWED_FILE_SIGNATURES entry "${entry}". Expected "hex:mime/type"`,
                );
            }
            if (!allowedTypes.includes(mime)) {
                throw new Error(
                    `ALLOWED_FILE_SIGNATURES uses "${mime}", which is not listed in ALLOWED_FILE_TYPES`,
                );
            }

            result[hex.toLowerCase()] = mime;
        }

        return result;
    }

    /**
     * Everything the file-validation constants file needs, parsed and typed.
     */
    public static getFileConfig(): FileConfig {
        return {
            maxFileSizeStr: this.get("VALIDATE_MAX_FILE_SIZE_STR"),
            maxFileSizeNumber: this.getNumber("VALIDATE_MAX_FILE_SIZE_NUMBER"),
            maxFileSize: this.getNumber("MAX_FILE_SIZE"),
            allowedImageFormats: this.getList("ALLOWED_IMAGE_FORMATS"),
            allowedImageMimeTypes: this.getList("ALLOWED_IMAGE_MIME_TYPES"),
            allowedDocumentFormats: this.getList("ALLOWED_DOCUMENT_FORMATS"),
            allowedDocumentMimeTypes: this.getList("ALLOWED_DOCUMENT_MIME_TYPES"),
            allowedFileFormats: this.getList("ALLOWED_FILE_FORMATS"),
            allowedFileMimeTypes: this.getList("ALLOWED_FILE_MIME_TYPES"),
            allowedFileTypes: this.getList("ALLOWED_FILE_TYPES"),
            allowedFileSignatures: this.getFileSignatures(),
            cloudinaryFolder: this.get("CLOUDINARY_FOLDER"),
            cloudinaryImageResourceType: this.get("CLOUDINARY_IMAGE_RESOURCE_TYPE"),
            cloudinaryDocumentResourceType: this.get("CLOUDINARY_DOCUMENT_RESOURCE_TYPE"),
            projectName: this.get("PROJECT_NAME"),
        };
    }

    public static isProduction(): boolean {
        return this.get("NODE_ENV") === "production";
    }

    public static isDevelopment(): boolean {
        return this.get("NODE_ENV") === "development";
    }

    private static assertValidUrl(key: string, value: string): void {
        try {
            new URL(value);
        } catch {
            throw new Error(`${key} must be a valid URL`);
        }
    }
}
