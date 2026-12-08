import crypto from "crypto";
import { redis } from "@/server/lib/redis";

export const PUBLIC_KEY_ALGORITHM = "ECDSA_P256_SHA256" as const;
export const TIMESTAMP_TOLERANCE_MS = 60_000; // +-60 seconds
export const REPLAY_TTL_SECONDS = 120; // 2 minutes (> 2 * tolerance)
export const EMPTY_BODY_SHA256 =
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

export interface CanonicalRequestInput {
    method: string;
    pathWithQuery: string;
    timestamp: string | number;
    requestId: string;
    bodySha256: string;
    deviceId: string;
}

export interface LoginProofInput {
    email: string;
    deviceId: string;
    timestamp: number;
    nonce: string;
}

export class DeviceCryptoHelper {
    // public static isDeviceFingerprintMatch(
    //     registeredFingerprint: string | null | undefined,
    //     requestFingerprint: string | null | undefined
    // ): boolean {
    //     return Boolean(
    //         registeredFingerprint &&
    //         requestFingerprint &&
    //         registeredFingerprint === requestFingerprint
    //     );
    // }

    public static isDeviceFingerprintMatch(
        stored: string | null | undefined,
        provided: string | null | undefined
    ): boolean {
        if (!stored || !provided) return false;
        const a = Buffer.from(stored);
        const b = Buffer.from(provided);
        if (a.length !== b.length) return false;
        return crypto.timingSafeEqual(a, b);
    }

    public static sha256Hex(input: string | Uint8Array | ArrayBuffer): string {
        if (typeof input === "string") {
            return crypto.createHash("sha256").update(input, "utf8").digest("hex");
        }
        if (input instanceof ArrayBuffer) {
            return crypto.createHash("sha256").update(Buffer.from(input)).digest("hex");
        }
        return crypto.createHash("sha256").update(input).digest("hex");
    }

    public static buildCanonicalPayload(input: CanonicalRequestInput): string {
        return [
            input.method.toUpperCase(),
            input.pathWithQuery,
            String(input.timestamp),
            input.requestId,
            input.bodySha256,
            input.deviceId,
        ].join("\n");
    }

    public static buildLoginProofPayload(input: LoginProofInput): string {
        return [
            "LOGIN_PROOF",
            input.email.trim().toLowerCase(),
            input.deviceId,
            String(input.timestamp),
            input.nonce,
        ].join("\n");
    }

    public static isValidTimestamp(
        timestampMs: number,
        toleranceMs: number = TIMESTAMP_TOLERANCE_MS
    ): boolean {
        if (!Number.isFinite(timestampMs) || timestampMs <= 0) {
            return false;
        }
        const diff = Math.abs(Date.now() - timestampMs);
        return diff <= toleranceMs;
    }

    public static async checkAndRecordReplay(
        deviceId: string,
        requestId: string
    ): Promise<boolean> {
        if (!deviceId || !requestId || requestId.length < 16 || requestId.length > 128) {
            return false;
        }

        const key = `auth:replay:${deviceId}:${requestId}`;
        const result = await redis.set(key, "1", {
            ex: REPLAY_TTL_SECONDS,
            nx: true,
        });

        return result === "OK";
    }

    public static async verifyEcdsaP256Signature(params: {
        publicKeyBase64: string;
        payload: string;
        signatureBase64: string;
    }): Promise<boolean> {
        try {
            const spkiBytes = Buffer.from(params.publicKeyBase64, "base64");
            const sigBytes = Buffer.from(params.signatureBase64, "base64");

            if (spkiBytes.length < 32 || sigBytes.length === 0) {
                return false;
            }

            const cryptoKey = await globalThis.crypto.subtle.importKey(
                "spki",
                spkiBytes,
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
                sigBytes,
                data
            );
        } catch {
            return false;
        }
    }

    public static async isValidSpkiPublicKey(publicKeyBase64: string): Promise<boolean> {
        try {
            const spkiBytes = Buffer.from(publicKeyBase64, "base64");
            if (spkiBytes.length < 32) {
                return false;
            }
            await globalThis.crypto.subtle.importKey(
                "spki",
                spkiBytes,
                {
                    name: "ECDSA",
                    namedCurve: "P-256",
                },
                false,
                ["verify"]
            );
            return true;
        } catch {
            return false;
        }
    }
}
