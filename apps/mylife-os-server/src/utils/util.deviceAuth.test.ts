
import { describe, expect, it } from "bun:test";
import { DeviceCryptoHelper } from "./util.deviceCrypto";
import { SessionHelper } from "./util.session";

const API_ORIGIN = "https://api.mylifeos.test";
const APP_ORIGIN = "https://app.mylifeos.test";

const DEVICE_ID = "550e8400-e29b-41d4-a716-446655440000";
const REQUEST_ID = "660e8400-e29b-41d4-a716-446655440001";
const LOGIN_NONCE = "770e8400-e29b-41d4-a716-446655440002";

/**
 * Generate an ECDSA P-256 Key Pair.
 *
 * Private Key is non-extractable, matching frontend behavior.
 */
async function createBrowserKeyPair() {
    const keyPair = await globalThis.crypto.subtle.generateKey(
        {
            name: "ECDSA",
            namedCurve: "P-256",
        },
        false,
        ["sign", "verify"]
    );

    const spki = await globalThis.crypto.subtle.exportKey(
        "spki",
        keyPair.publicKey
    );

    return {
        keyPair,
        publicKeyBase64: Buffer.from(spki).toString("base64"),
    };
}

/**
 * Sign a canonical payload using a browser Private Key.
 */
async function signPayload(
    privateKey: CryptoKey,
    payload: string
): Promise<string> {
    const encoded = new TextEncoder().encode(payload);

    const signature = await globalThis.crypto.subtle.sign(
        {
            name: "ECDSA",
            hash: "SHA-256",
        },
        privateKey,
        encoded
    );

    return Buffer.from(signature).toString("base64");
}

describe("Device-Bound Authentication & Session Security", () => {
    // ==========================================
    // 1. Browser Fingerprint
    // ==========================================

    describe("Browser Fingerprint", () => {
        it("matches identical SHA-256 fingerprints", () => {
            const fingerprint = "a".repeat(64);

            expect(
                DeviceCryptoHelper.isDeviceFingerprintMatch(
                    fingerprint,
                    fingerprint
                )
            ).toBe(true);
        });

        it("rejects different fingerprints", () => {
            expect(
                DeviceCryptoHelper.isDeviceFingerprintMatch(
                    "a".repeat(64),
                    "b".repeat(64)
                )
            ).toBe(false);
        });

        it("rejects missing fingerprints", () => {
            expect(
                DeviceCryptoHelper.isDeviceFingerprintMatch(
                    null,
                    "a".repeat(64)
                )
            ).toBe(false);

            expect(
                DeviceCryptoHelper.isDeviceFingerprintMatch(
                    "a".repeat(64),
                    undefined
                )
            ).toBe(false);

            expect(
                DeviceCryptoHelper.isDeviceFingerprintMatch(
                    "a".repeat(64),
                    ""
                )
            ).toBe(false);
        });

        it("rejects invalid fingerprint formats", () => {
            expect(
                DeviceCryptoHelper.isDeviceFingerprintMatch(
                    "device-fingerprint",
                    "device-fingerprint"
                )
            ).toBe(false);

            expect(
                DeviceCryptoHelper.isDeviceFingerprintMatch(
                    "a".repeat(63),
                    "a".repeat(63)
                )
            ).toBe(false);

            expect(
                DeviceCryptoHelper.isDeviceFingerprintMatch(
                    "z".repeat(64),
                    "z".repeat(64)
                )
            ).toBe(false);
        });

        it("compares hexadecimal fingerprints case-insensitively", () => {
            expect(
                DeviceCryptoHelper.isDeviceFingerprintMatch(
                    "A".repeat(64),
                    "a".repeat(64)
                )
            ).toBe(true);
        });
    });

    // ==========================================
    // 2. SHA-256
    // ==========================================

    describe("SHA-256", () => {
        it("generates the correct SHA-256 hash for empty input", () => {
            expect(
                DeviceCryptoHelper.sha256Hex("")
            ).toBe(
                "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
            );
        });

        it("generates a 64-character hexadecimal hash", () => {
            const hash = DeviceCryptoHelper.sha256Hex(
                '{"name":"Meej"}'
            );

            expect(hash).toHaveLength(64);
            expect(hash).toMatch(/^[a-f0-9]{64}$/);
        });

        it("generates identical hashes for identical bytes", () => {
            const input = '{"name":"Meej"}';

            const stringHash =
                DeviceCryptoHelper.sha256Hex(input);

            const bufferHash =
                DeviceCryptoHelper.sha256Hex(
                    new TextEncoder().encode(input)
                );

            expect(stringHash).toBe(bufferHash);
        });

        it("generates different hashes for different input", () => {
            const hash1 =
                DeviceCryptoHelper.sha256Hex('{"name":"Meej"}');

            const hash2 =
                DeviceCryptoHelper.sha256Hex('{"name":"Houa"}');

            expect(hash1).not.toBe(hash2);
        });
    });

    // ==========================================
    // 3. Origin Validation
    // ==========================================

    describe("Origin Validation", () => {
        const allowedOrigins = [
            APP_ORIGIN,
            API_ORIGIN,
        ];

        it("accepts an explicitly allowed frontend origin", () => {
            expect(
                DeviceCryptoHelper.isAllowedOrigin(
                    APP_ORIGIN,
                    allowedOrigins
                )
            ).toBe(true);
        });

        it("accepts an explicitly allowed API origin", () => {
            expect(
                DeviceCryptoHelper.isAllowedOrigin(
                    API_ORIGIN,
                    allowedOrigins
                )
            ).toBe(true);
        });

        it("rejects an unknown origin", () => {
            expect(
                DeviceCryptoHelper.isAllowedOrigin(
                    "https://attacker.example.com",
                    allowedOrigins
                )
            ).toBe(false);
        });

        it("rejects origins containing paths", () => {
            expect(
                DeviceCryptoHelper.isAllowedOrigin(
                    `${APP_ORIGIN}/login`,
                    allowedOrigins
                )
            ).toBe(false);
        });

        it("rejects origins containing credentials", () => {
            expect(
                DeviceCryptoHelper.isAllowedOrigin(
                    "https://user:password@app.mylifeos.test",
                    allowedOrigins
                )
            ).toBe(false);
        });

        it("rejects missing origins", () => {
            expect(
                DeviceCryptoHelper.isAllowedOrigin(
                    null,
                    allowedOrigins
                )
            ).toBe(false);
        });
    });

    // ==========================================
    // 4. Canonical Request Payload
    // ==========================================

    describe("Canonical Request Payload", () => {
        const commonInput = {
            origin: API_ORIGIN,
            method: "POST",
            pathWithQuery: "/trpc/app.auth.getSession?batch=1",
            timestamp: Date.now(),
            requestId: REQUEST_ID,
            bodySha256: DeviceCryptoHelper.sha256Hex(
                '{"0":{"json":{"otp":"123456"}}}'
            ),
            deviceId: DEVICE_ID,
        };

        it("builds the correct versioned canonical payload", () => {
            const payload =
                DeviceCryptoHelper.buildCanonicalPayload(commonInput);

            expect(payload.split("\n")).toEqual([
                "MYLIFEOS_DEVICE_REQUEST_V1",
                API_ORIGIN,
                "POST",
                "/trpc/app.auth.getSession?batch=1",
                String(commonInput.timestamp),
                REQUEST_ID,
                commonInput.bodySha256,
                DEVICE_ID,
            ]);
        });

        it("normalizes HTTP methods to uppercase", () => {
            const payload =
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...commonInput,
                    method: "post",
                });

            expect(payload.split("\n")[2]).toBe("POST");
        });

        it("rejects invalid origin", () => {
            expect(() =>
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...commonInput,
                    origin: "invalid-origin",
                })
            ).toThrow("Invalid canonical request origin");
        });

        it("rejects invalid request ID", () => {
            expect(() =>
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...commonInput,
                    requestId: "invalid-request-id",
                })
            ).toThrow("Invalid request ID");
        });

        it("rejects invalid SHA-256 body hash", () => {
            expect(() =>
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...commonInput,
                    bodySha256: "invalid-hash",
                })
            ).toThrow("Invalid request body SHA-256");
        });

        it("rejects paths that do not start with slash", () => {
            expect(() =>
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...commonInput,
                    pathWithQuery: "api/users",
                })
            ).toThrow("Invalid request path");
        });

        it("rejects paths containing fragments", () => {
            expect(() =>
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...commonInput,
                    pathWithQuery: "/api/users#profile",
                })
            ).toThrow("Invalid request path");
        });

        it("rejects newline injection", () => {
            expect(() =>
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...commonInput,
                    pathWithQuery: "/api/users\nADMIN",
                })
            ).toThrow("Invalid request path");
        });
    });

    // ==========================================
    // 5. ECDSA Public Key Validation
    // ==========================================

    describe("ECDSA Public Key Validation", () => {
        it("accepts a valid ECDSA P-256 SPKI public key", async () => {
            const browser = await createBrowserKeyPair();

            const result =
                await DeviceCryptoHelper.isValidSpkiPublicKey(
                    browser.publicKeyBase64
                );

            expect(result).toBe(true);
        });

        it("rejects an invalid public key", async () => {
            expect(
                await DeviceCryptoHelper.isValidSpkiPublicKey(
                    "invalid-public-key"
                )
            ).toBe(false);
        });

        it("rejects an empty public key", async () => {
            expect(
                await DeviceCryptoHelper.isValidSpkiPublicKey("")
            ).toBe(false);
        });
    });

    // ==========================================
    // 6. ECDSA Request Signature
    // ==========================================

    describe("ECDSA P-256 Request Signature", () => {
        it("verifies a valid browser signature", async () => {
            const legitimateBrowser =
                await createBrowserKeyPair();

            const bodySha256 =
                DeviceCryptoHelper.sha256Hex(
                    '{"0":{"json":{"otp":"123456"}}}'
                );

            const payload =
                DeviceCryptoHelper.buildCanonicalPayload({
                    origin: API_ORIGIN,
                    method: "POST",
                    pathWithQuery:
                        "/trpc/app.auth.getSession?batch=1",
                    timestamp: Date.now(),
                    requestId: REQUEST_ID,
                    bodySha256,
                    deviceId: DEVICE_ID,
                });

            const signature = await signPayload(
                legitimateBrowser.keyPair.privateKey,
                payload
            );

            const result =
                await DeviceCryptoHelper.verifyEcdsaP256Signature({
                    publicKeyBase64:
                        legitimateBrowser.publicKeyBase64,
                    payload,
                    signatureBase64: signature,
                });

            expect(result).toBe(true);
        });

        it("rejects a signature generated by another browser", async () => {
            const legitimateBrowser =
                await createBrowserKeyPair();

            const attackerBrowser =
                await createBrowserKeyPair();

            const payload =
                DeviceCryptoHelper.buildCanonicalPayload({
                    origin: API_ORIGIN,
                    method: "POST",
                    pathWithQuery: "/api/profile",
                    timestamp: Date.now(),
                    requestId: REQUEST_ID,
                    bodySha256:
                        DeviceCryptoHelper.sha256Hex("{}"),
                    deviceId: DEVICE_ID,
                });

            const attackerSignature = await signPayload(
                attackerBrowser.keyPair.privateKey,
                payload
            );

            const result =
                await DeviceCryptoHelper.verifyEcdsaP256Signature({
                    publicKeyBase64:
                        legitimateBrowser.publicKeyBase64,
                    payload,
                    signatureBase64: attackerSignature,
                });

            expect(result).toBe(false);
        });

        it("rejects a tampered request body", async () => {
            const browser = await createBrowserKeyPair();

            const common = {
                origin: API_ORIGIN,
                method: "POST",
                pathWithQuery: "/api/profile",
                timestamp: Date.now(),
                requestId: REQUEST_ID,
                deviceId: DEVICE_ID,
            };

            const originalPayload =
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...common,
                    bodySha256:
                        DeviceCryptoHelper.sha256Hex(
                            '{"name":"Meej"}'
                        ),
                });

            const signature = await signPayload(
                browser.keyPair.privateKey,
                originalPayload
            );

            const tamperedPayload =
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...common,
                    bodySha256:
                        DeviceCryptoHelper.sha256Hex(
                            '{"role":"ADMIN"}'
                        ),
                });

            const result =
                await DeviceCryptoHelper.verifyEcdsaP256Signature({
                    publicKeyBase64: browser.publicKeyBase64,
                    payload: tamperedPayload,
                    signatureBase64: signature,
                });

            expect(result).toBe(false);
        });

        it("rejects a tampered HTTP method", async () => {
            const browser = await createBrowserKeyPair();

            const common = {
                origin: API_ORIGIN,
                pathWithQuery: "/api/profile",
                timestamp: Date.now(),
                requestId: REQUEST_ID,
                bodySha256: DeviceCryptoHelper.sha256Hex("{}"),
                deviceId: DEVICE_ID,
            };

            const originalPayload =
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...common,
                    method: "POST",
                });

            const signature = await signPayload(
                browser.keyPair.privateKey,
                originalPayload
            );

            const tamperedPayload =
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...common,
                    method: "DELETE",
                });

            const result =
                await DeviceCryptoHelper.verifyEcdsaP256Signature({
                    publicKeyBase64: browser.publicKeyBase64,
                    payload: tamperedPayload,
                    signatureBase64: signature,
                });

            expect(result).toBe(false);
        });

        it("rejects a tampered API origin", async () => {
            const browser = await createBrowserKeyPair();

            const common = {
                method: "POST",
                pathWithQuery: "/api/profile",
                timestamp: Date.now(),
                requestId: REQUEST_ID,
                bodySha256: DeviceCryptoHelper.sha256Hex("{}"),
                deviceId: DEVICE_ID,
            };

            const originalPayload =
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...common,
                    origin: API_ORIGIN,
                });

            const signature = await signPayload(
                browser.keyPair.privateKey,
                originalPayload
            );

            const tamperedPayload =
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...common,
                    origin: "https://attacker.example.com",
                });

            const result =
                await DeviceCryptoHelper.verifyEcdsaP256Signature({
                    publicKeyBase64: browser.publicKeyBase64,
                    payload: tamperedPayload,
                    signatureBase64: signature,
                });

            expect(result).toBe(false);
        });

        it("rejects a tampered request path", async () => {
            const browser = await createBrowserKeyPair();

            const common = {
                origin: API_ORIGIN,
                method: "POST",
                timestamp: Date.now(),
                requestId: REQUEST_ID,
                bodySha256: DeviceCryptoHelper.sha256Hex("{}"),
                deviceId: DEVICE_ID,
            };

            const originalPayload =
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...common,
                    pathWithQuery: "/api/profile",
                });

            const signature = await signPayload(
                browser.keyPair.privateKey,
                originalPayload
            );

            const tamperedPayload =
                DeviceCryptoHelper.buildCanonicalPayload({
                    ...common,
                    pathWithQuery: "/api/admin",
                });

            const result =
                await DeviceCryptoHelper.verifyEcdsaP256Signature({
                    publicKeyBase64: browser.publicKeyBase64,
                    payload: tamperedPayload,
                    signatureBase64: signature,
                });

            expect(result).toBe(false);
        });

        it("rejects a malformed signature", async () => {
            const browser = await createBrowserKeyPair();

            const result =
                await DeviceCryptoHelper.verifyEcdsaP256Signature({
                    publicKeyBase64: browser.publicKeyBase64,
                    payload: "test-payload",
                    signatureBase64: "invalid-signature",
                });

            expect(result).toBe(false);
        });

        it("rejects a signature with an incorrect length", async () => {
            const browser = await createBrowserKeyPair();

            const invalidSignature = Buffer.alloc(32).toString("base64");

            const result =
                await DeviceCryptoHelper.verifyEcdsaP256Signature({
                    publicKeyBase64: browser.publicKeyBase64,
                    payload: "test-payload",
                    signatureBase64: invalidSignature,
                });

            expect(result).toBe(false);
        });
    });

    // ==========================================
    // 7. Timestamp Validation
    // ==========================================

    describe("Timestamp Validation", () => {
        it("accepts the current timestamp", () => {
            expect(
                DeviceCryptoHelper.isValidTimestamp(Date.now())
            ).toBe(true);
        });

        it("accepts a timestamp inside the tolerance window", () => {
            const now = Date.now();

            expect(
                DeviceCryptoHelper.isValidTimestamp(now - 30_000)
            ).toBe(true);
        });

        it("rejects expired timestamps", () => {
            const now = Date.now();

            expect(
                DeviceCryptoHelper.isValidTimestamp(now - 120_000)
            ).toBe(false);
        });

        it("rejects future timestamps outside the tolerance window", () => {
            const now = Date.now();

            expect(
                DeviceCryptoHelper.isValidTimestamp(now + 120_000)
            ).toBe(false);
        });

        it("rejects invalid timestamp values", () => {
            expect(
                DeviceCryptoHelper.isValidTimestamp(NaN)
            ).toBe(false);

            expect(
                DeviceCryptoHelper.isValidTimestamp(Infinity)
            ).toBe(false);

            expect(
                DeviceCryptoHelper.isValidTimestamp(0)
            ).toBe(false);

            expect(
                DeviceCryptoHelper.isValidTimestamp(-1)
            ).toBe(false);
        });
    });

    // ==========================================
    // 8. Login Proof Payload
    // ==========================================

    describe("Login Proof Payload", () => {
        const commonInput = {
            origin: APP_ORIGIN,
            email: "User@Example.com",
            deviceId: DEVICE_ID,
            timestamp: Date.now(),
            nonce: LOGIN_NONCE,
        };

        it("builds the correct versioned login proof payload", () => {
            const payload =
                DeviceCryptoHelper.buildLoginProofPayload(
                    commonInput
                );

            expect(payload.split("\n")).toEqual([
                "MYLIFEOS_LOGIN_PROOF_V1",
                APP_ORIGIN,
                "user@example.com",
                DEVICE_ID,
                String(commonInput.timestamp),
                LOGIN_NONCE,
            ]);
        });

        it("normalizes email to lowercase", () => {
            const payload =
                DeviceCryptoHelper.buildLoginProofPayload({
                    ...commonInput,
                    email: "USER@EXAMPLE.COM",
                });

            expect(payload).toContain("user@example.com");
        });

        it("rejects invalid origin", () => {
            expect(() =>
                DeviceCryptoHelper.buildLoginProofPayload({
                    ...commonInput,
                    origin: "invalid-origin",
                })
            ).toThrow("Invalid login origin");
        });

        it("rejects an invalid nonce", () => {
            expect(() =>
                DeviceCryptoHelper.buildLoginProofPayload({
                    ...commonInput,
                    nonce: "invalid-nonce",
                })
            ).toThrow("Invalid login nonce");
        });

        it("rejects an empty email", () => {
            expect(() =>
                DeviceCryptoHelper.buildLoginProofPayload({
                    ...commonInput,
                    email: "   ",
                })
            ).toThrow("Invalid login email");
        });

        it("verifies a valid Login Proof signature", async () => {
            const browser = await createBrowserKeyPair();

            const payload =
                DeviceCryptoHelper.buildLoginProofPayload({
                    ...commonInput,
                    timestamp: Date.now(),
                });

            const signature = await signPayload(
                browser.keyPair.privateKey,
                payload
            );

            const result =
                await DeviceCryptoHelper.verifyEcdsaP256Signature({
                    publicKeyBase64: browser.publicKeyBase64,
                    payload,
                    signatureBase64: signature,
                });

            expect(result).toBe(true);
        });

        it("rejects a Login Proof signed for another origin", async () => {
            const browser = await createBrowserKeyPair();

            const originalPayload =
                DeviceCryptoHelper.buildLoginProofPayload(
                    commonInput
                );

            const signature = await signPayload(
                browser.keyPair.privateKey,
                originalPayload
            );

            const tamperedPayload =
                DeviceCryptoHelper.buildLoginProofPayload({
                    ...commonInput,
                    origin: "https://attacker.example.com",
                });

            const result =
                await DeviceCryptoHelper.verifyEcdsaP256Signature({
                    publicKeyBase64: browser.publicKeyBase64,
                    payload: tamperedPayload,
                    signatureBase64: signature,
                });

            expect(result).toBe(false);
        });

        it("rejects a Login Proof signed for another email", async () => {
            const browser = await createBrowserKeyPair();

            const originalPayload =
                DeviceCryptoHelper.buildLoginProofPayload(
                    commonInput
                );

            const signature = await signPayload(
                browser.keyPair.privateKey,
                originalPayload
            );

            const tamperedPayload =
                DeviceCryptoHelper.buildLoginProofPayload({
                    ...commonInput,
                    email: "attacker@example.com",
                });

            const result =
                await DeviceCryptoHelper.verifyEcdsaP256Signature({
                    publicKeyBase64: browser.publicKeyBase64,
                    payload: tamperedPayload,
                    signatureBase64: signature,
                });

            expect(result).toBe(false);
        });

        it("rejects a Login Proof signed by another browser", async () => {
            const legitimateBrowser =
                await createBrowserKeyPair();

            const attackerBrowser =
                await createBrowserKeyPair();

            const payload =
                DeviceCryptoHelper.buildLoginProofPayload(
                    commonInput
                );

            const attackerSignature = await signPayload(
                attackerBrowser.keyPair.privateKey,
                payload
            );

            const result =
                await DeviceCryptoHelper.verifyEcdsaP256Signature({
                    publicKeyBase64:
                        legitimateBrowser.publicKeyBase64,
                    payload,
                    signatureBase64: attackerSignature,
                });

            expect(result).toBe(false);
        });
    });

    // ==========================================
    // 9. Session Security
    // ==========================================

    describe("Session Security", () => {
        it("generates unique opaque session tokens", () => {
            const raw1 = SessionHelper.generateSessionToken();
            const raw2 = SessionHelper.generateSessionToken();

            const hash1 =
                SessionHelper.hashSessionToken(raw1);

            expect(raw1.length).toBeGreaterThanOrEqual(40);
            expect(raw1).not.toBe(raw2);

            expect(hash1).toHaveLength(64);
            expect(hash1).not.toBe(raw1);

            expect(
                SessionHelper.hashSessionToken(raw1)
            ).toBe(hash1);
        });
    });
});
