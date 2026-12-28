
import crypto from "crypto";
import { askAgainWhenSlow, redis } from "@/server/lib/redis";

export const PUBLIC_KEY_ALGORITHM = "ECDSA_P256_SHA256" as const;

export const REQUEST_SIGNATURE_VERSION =
    "MYLIFEOS_DEVICE_REQUEST_V1" as const;

export const LOGIN_SIGNATURE_VERSION =
    "MYLIFEOS_LOGIN_PROOF_V1" as const;

export const TIMESTAMP_TOLERANCE_MS = 60_000;
export const REPLAY_TTL_SECONDS = 120;

export const EMPTY_BODY_SHA256 =
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

export interface CanonicalRequestInput {
    origin: string;
    method: string;
    pathWithQuery: string;
    timestamp: string | number;
    requestId: string;
    bodySha256: string;
    deviceId: string;
}

export interface LoginProofInput {
    origin: string;
    email: string;
    deviceId: string;
    timestamp: number;
    nonce: string;
}

export class DeviceCryptoHelper {
    /**
     * Validate UUID format.
     * Frontend generates UUID using crypto.randomUUID().
     */
    private static isValidUuid(value: string): boolean {
        return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
            value
        );
    }

    /**
     * Prevent newline injection into canonical payload fields.
     */
    private static isSafeField(value: string): boolean {
        return (
            typeof value === "string" &&
            value.length > 0 &&
            !/[\r\n]/.test(value)
        );
    }

    /**
     * Check whether the supplied value is a canonical HTTP(S) origin.
     *
     * Example:
     * https://app.mylifeos.com
     */
    private static isCanonicalOrigin(origin: string): boolean {
        try {
            if (!origin || !this.isSafeField(origin)) {
                return false;
            }

            const parsed = new URL(origin);

            return (
                (parsed.protocol === "https:" ||
                    parsed.protocol === "http:") &&
                parsed.origin === origin &&
                !parsed.username &&
                !parsed.password
            );
        } catch {
            return false;
        }
    }

    /**
     * Validate a SHA-256 hexadecimal digest.
     */
    private static isValidSha256(value: string): boolean {
        return /^[a-f0-9]{64}$/i.test(value);
    }

    /**
     * Strict Base64 decoder.
     *
     * Buffer.from(value, "base64") alone is permissive.
     * This also checks canonical Base64 encoding.
     */
    private static decodeBase64(
        value: string,
        maxBytes = 1024
    ): Buffer | null {
        try {
            if (
                !value ||
                !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
                    value
                )
            ) {
                return null;
            }

            const decoded = Buffer.from(value, "base64");

            if (
                decoded.length === 0 ||
                decoded.length > maxBytes ||
                decoded.toString("base64") !== value
            ) {
                return null;
            }

            return decoded;
        } catch {
            return null;
        }
    }

    /**
     * Compare browser fingerprints.
     *
     * Fingerprints are risk signals, not cryptographic device proof.
     * Expected format: 64 hexadecimal characters.
     */
    public static isDeviceFingerprintMatch(
        stored: string | null | undefined,
        provided: string | null | undefined
    ): boolean {
        if (
            !stored ||
            !provided ||
            !this.isValidSha256(stored) ||
            !this.isValidSha256(provided)
        ) {
            return false;
        }

        const a = Buffer.from(stored, "hex");
        const b = Buffer.from(provided, "hex");

        if (a.length !== b.length) {
            return false;
        }

        return crypto.timingSafeEqual(a, b);
    }

    /**
     * Generate SHA-256 hexadecimal digest.
     */
    public static sha256Hex(
        input: string | Uint8Array | ArrayBuffer
    ): string {
        const hash = crypto.createHash("sha256");

        if (typeof input === "string") {
            hash.update(input, "utf8");
        } else if (input instanceof ArrayBuffer) {
            hash.update(Buffer.from(input));
        } else {
            hash.update(input);
        }

        return hash.digest("hex");
    }

    /**
     * Verify an origin against an explicit allowlist.
     *
     * Never trust an arbitrary client-supplied origin.
     */
    public static isAllowedOrigin(
        origin: string | null | undefined,
        allowedOrigins: readonly string[]
    ): boolean {
        if (!origin || !this.isCanonicalOrigin(origin)) {
            return false;
        }

        return allowedOrigins.some((allowed) => {
            return (
                this.isCanonicalOrigin(allowed) &&
                allowed === origin
            );
        });
    }

    /**
     * Build Request Signature Payload.
     *
     * MUST match frontend signCanonicalRequest().
     */
    public static buildCanonicalPayload(
        input: CanonicalRequestInput
    ): string {
        const method = input.method.toUpperCase();

        if (!this.isCanonicalOrigin(input.origin)) {
            throw new Error("Invalid canonical request origin");
        }

        if (!/^[!#$%&'*+\-.^_`|~0-9A-Z]+$/.test(method)) {
            throw new Error("Invalid HTTP method");
        }

        if (
            !this.isSafeField(input.pathWithQuery) ||
            !input.pathWithQuery.startsWith("/") ||
            input.pathWithQuery.includes("#")
        ) {
            throw new Error("Invalid request path");
        }

        if (!this.isValidUuid(input.requestId)) {
            throw new Error("Invalid request ID");
        }

        if (!this.isValidSha256(input.bodySha256)) {
            throw new Error("Invalid request body SHA-256");
        }

        if (!this.isSafeField(input.deviceId)) {
            throw new Error("Invalid device ID");
        }

        return [
            REQUEST_SIGNATURE_VERSION,
            input.origin,
            method,
            input.pathWithQuery,
            String(input.timestamp),
            input.requestId,
            input.bodySha256.toLowerCase(),
            input.deviceId,
        ].join("\n");
    }

    /**
     * Build Login Proof Payload.
     *
     * MUST match frontend signLoginProof().
     */
    public static buildLoginProofPayload(
        input: LoginProofInput
    ): string {
        const normalizedEmail = input.email.trim().toLowerCase();

        if (!this.isCanonicalOrigin(input.origin)) {
            throw new Error("Invalid login origin");
        }

        if (!this.isSafeField(normalizedEmail)) {
            throw new Error("Invalid login email");
        }

        if (!this.isSafeField(input.deviceId)) {
            throw new Error("Invalid device ID");
        }

        if (!this.isValidUuid(input.nonce)) {
            throw new Error("Invalid login nonce");
        }

        return [
            LOGIN_SIGNATURE_VERSION,
            input.origin,
            normalizedEmail,
            input.deviceId,
            String(input.timestamp),
            input.nonce,
        ].join("\n");
    }

    /**
     * Check request timestamp tolerance.
     *
     * Default tolerance: +/- 60 seconds.
     */
    public static isValidTimestamp(
        timestampMs: number,
        toleranceMs: number = TIMESTAMP_TOLERANCE_MS
    ): boolean {
        if (
            !Number.isSafeInteger(timestampMs) ||
            timestampMs <= 0 ||
            !Number.isSafeInteger(toleranceMs) ||
            toleranceMs < 0
        ) {
            return false;
        }

        return Math.abs(Date.now() - timestampMs) <= toleranceMs;
    }

    /**
     * True for the first caller that claims this key, false for everyone after it.
     *
     * Every call writes a value of its own (NX: only when the key is free) and reads whose value
     * is there. So a call that Redis received twice, because its first answer got lost, still
     * recognises itself, while a replayed request finds the value of someone else.
     */
    private static async claimOnce(key: string): Promise<boolean> {
        const claim = crypto.randomUUID();
        const [, owner] = await askAgainWhenSlow(() =>
            redis
                .pipeline()
                .set(key, claim, { ex: REPLAY_TTL_SECONDS, nx: true })
                .get<string>(key)
                .exec()
        );
        return owner === claim;
    }

    /**
     * Check and atomically record a signed API Request ID.
     *
     * Redis NX ensures that only one concurrent request
     * can successfully claim the same ID.
     */
    public static async checkAndRecordReplay(
        deviceId: string,
        requestId: string
    ): Promise<boolean> {
        if (
            !this.isSafeField(deviceId) ||
            deviceId.length > 128 ||
            !this.isValidUuid(requestId)
        ) {
            return false;
        }

        return this.claimOnce(`auth:replay:${encodeURIComponent(deviceId)}:${requestId}`);
    }

    /**
     * Check and atomically record a Login Proof nonce.
     *
     * This prevents a captured Login Proof from being reused.
     */
    public static async checkAndRecordLoginNonce(
        deviceId: string,
        nonce: string
    ): Promise<boolean> {
        if (
            !this.isSafeField(deviceId) ||
            deviceId.length > 128 ||
            !this.isValidUuid(nonce)
        ) {
            return false;
        }

        return this.claimOnce(`auth:login-replay:${encodeURIComponent(deviceId)}:${nonce}`);
    }

    /**
     * Verify ECDSA P-256 Digital Signature.
     *
     * Web Crypto ECDSA signatures use 64-byte IEEE P1363:
     * 32-byte R + 32-byte S.
     */
    public static async verifyEcdsaP256Signature(params: {
        publicKeyBase64: string;
        payload: string;
        signatureBase64: string;
    }): Promise<boolean> {
        try {
            if (
                !params.payload ||
                !this.isSafeField(params.publicKeyBase64) ||
                !this.isSafeField(params.signatureBase64)
            ) {
                return false;
            }

            const spkiBytes = this.decodeBase64(
                params.publicKeyBase64,
                1024
            );

            const sigBytes = this.decodeBase64(
                params.signatureBase64,
                128
            );

            if (
                !spkiBytes ||
                !sigBytes ||
                spkiBytes.length < 32 ||
                sigBytes.length !== 64
            ) {
                return false;
            }

            const cryptoKey =
                await globalThis.crypto.subtle.importKey(
                    "spki",
                    new Uint8Array(spkiBytes),
                    {
                        name: "ECDSA",
                        namedCurve: "P-256",
                    },
                    false,
                    ["verify"]
                );

            const data = new TextEncoder().encode(params.payload);

            return await globalThis.crypto.subtle.verify(
                {
                    name: "ECDSA",
                    hash: "SHA-256",
                },
                cryptoKey,
                new Uint8Array(sigBytes),
                data
            );
        } catch {
            return false;
        }
    }

    /**
     * Validate an ECDSA P-256 SPKI Public Key.
     */
    public static async isValidSpkiPublicKey(
        publicKeyBase64: string
    ): Promise<boolean> {
        try {
            const spkiBytes = this.decodeBase64(
                publicKeyBase64,
                1024
            );

            if (!spkiBytes || spkiBytes.length < 32) {
                return false;
            }

            const key = await globalThis.crypto.subtle.importKey(
                "spki",
                new Uint8Array(spkiBytes),
                {
                    name: "ECDSA",
                    namedCurve: "P-256",
                },
                false,
                ["verify"]
            );

            return (
                key.type === "public" &&
                key.algorithm.name === "ECDSA"
            );
        } catch {
            return false;
        }
    }
}
