import { describe, expect, it } from "bun:test";
import { DeviceCryptoHelper } from "./util.deviceCrypto";
import { SessionHelper } from "./util.session";

async function createBrowserKeyPair() {
    const keyPair = await globalThis.crypto.subtle.generateKey(
        { name: "ECDSA", namedCurve: "P-256" },
        false,
        ["sign", "verify"]
    );
    const spki = await globalThis.crypto.subtle.exportKey("spki", keyPair.publicKey);
    const publicKeyBase64 = Buffer.from(spki).toString("base64");
    return { keyPair, publicKeyBase64 };
}

async function signPayload(privateKey: CryptoKey, payload: string): Promise<string> {
    const encoded = new TextEncoder().encode(payload);
    const sig = await globalThis.crypto.subtle.sign(
        { name: "ECDSA", hash: "SHA-256" },
        privateKey,
        encoded
    );
    return Buffer.from(sig).toString("base64");
}

describe("Device-Bound Authentication & Session Security", () => {
    it("requires a matching registered device fingerprint", () => {
        const registeredFingerprint = "device-fingerprint";

        expect(
            DeviceCryptoHelper.isDeviceFingerprintMatch(
                registeredFingerprint,
                registeredFingerprint
            )
        ).toBe(true);
        expect(
            DeviceCryptoHelper.isDeviceFingerprintMatch(registeredFingerprint, undefined)
        ).toBe(false);
        expect(
            DeviceCryptoHelper.isDeviceFingerprintMatch(registeredFingerprint, "")
        ).toBe(false);
        expect(
            DeviceCryptoHelper.isDeviceFingerprintMatch(registeredFingerprint, "other-device")
        ).toBe(false);
        expect(DeviceCryptoHelper.isDeviceFingerprintMatch(null, registeredFingerprint)).toBe(
            false
        );
    });

    it("generates opaque session tokens whose SHA-256 hash never equals the raw token", () => {
        const raw1 = SessionHelper.generateSessionToken();
        const raw2 = SessionHelper.generateSessionToken();
        const hash1 = SessionHelper.hashSessionToken(raw1);

        expect(raw1.length).toBeGreaterThanOrEqual(40);
        expect(raw1).not.toBe(raw2);
        expect(hash1).toHaveLength(64);
        expect(hash1).not.toBe(raw1);
        expect(SessionHelper.hashSessionToken(raw1)).toBe(hash1);
    });

    it("verifies valid ECDSA P-256 signature and rejects stolen cookie signed by another browser key", async () => {
        const legitimateBrowser = await createBrowserKeyPair();
        const attackerBrowser = await createBrowserKeyPair();

        const deviceId = "550e8400-e29b-41d4-a716-446655440000";
        const requestId = "660e8400-e29b-41d4-a716-446655440001";
        const timestamp = Date.now();
        const bodySha256 = DeviceCryptoHelper.sha256Hex('{"0":{"json":{"otp":"123456"}}}');

        const canonicalPayload = DeviceCryptoHelper.buildCanonicalPayload({
            method: "POST",
            pathWithQuery: "/trpc/app.auth.getSession?batch=1",
            timestamp,
            requestId,
            bodySha256,
            deviceId,
        });

        // 1. Legitimate browser signs with its non-extractable private key
        const validSig = await signPayload(legitimateBrowser.keyPair.privateKey, canonicalPayload);
        const validResult = await DeviceCryptoHelper.verifyEcdsaP256Signature({
            publicKeyBase64: legitimateBrowser.publicKeyBase64,
            payload: canonicalPayload,
            signatureBase64: validSig,
        });
        expect(validResult).toBe(true);

        // 2. Attacker copies cookie + deviceId + fingerprint to another browser and signs with attacker's key
        const attackerSig = await signPayload(attackerBrowser.keyPair.privateKey, canonicalPayload);
        const attackerResult = await DeviceCryptoHelper.verifyEcdsaP256Signature({
            publicKeyBase64: legitimateBrowser.publicKeyBase64,
            payload: canonicalPayload,
            signatureBase64: attackerSig,
        });
        expect(attackerResult).toBe(false);

        // 3. Attacker tampers with request body while reusing legitimate signature
        const tamperedPayload = DeviceCryptoHelper.buildCanonicalPayload({
            method: "POST",
            pathWithQuery: "/trpc/app.auth.getSession?batch=1",
            timestamp,
            requestId,
            bodySha256: DeviceCryptoHelper.sha256Hex('{"0":{"json":{"tampered":true}}}'),
            deviceId,
        });
        const tamperedResult = await DeviceCryptoHelper.verifyEcdsaP256Signature({
            publicKeyBase64: legitimateBrowser.publicKeyBase64,
            payload: tamperedPayload,
            signatureBase64: validSig,
        });
        expect(tamperedResult).toBe(false);
    });

    it("rejects expired or future timestamps outside the tolerance window", () => {
        const now = Date.now();
        expect(DeviceCryptoHelper.isValidTimestamp(now)).toBe(true);
        expect(DeviceCryptoHelper.isValidTimestamp(now - 30_000)).toBe(true);
        expect(DeviceCryptoHelper.isValidTimestamp(now - 120_000)).toBe(false);
        expect(DeviceCryptoHelper.isValidTimestamp(now + 120_000)).toBe(false);
        expect(DeviceCryptoHelper.isValidTimestamp(NaN)).toBe(false);
    });

    it("verifies login proof-of-possession signature", async () => {
        const browser = await createBrowserKeyPair();
        const email = "user@example.com";
        const deviceId = "550e8400-e29b-41d4-a716-446655440000";
        const timestamp = Date.now();
        const nonce = "770e8400-e29b-41d4-a716-446655440002";

        const payload = DeviceCryptoHelper.buildLoginProofPayload({
            email,
            deviceId,
            timestamp,
            nonce,
        });

        const sig = await signPayload(browser.keyPair.privateKey, payload);
        const ok = await DeviceCryptoHelper.verifyEcdsaP256Signature({
            publicKeyBase64: browser.publicKeyBase64,
            payload,
            signatureBase64: sig,
        });
        expect(ok).toBe(true);
    });
});
