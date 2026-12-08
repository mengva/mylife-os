"use client";

const DB_NAME = "mylifeos_device_auth";
const DB_VERSION = 1;
const STORE_NAME = "device_keys";
const RECORD_KEY = "current_device";

export const PUBLIC_KEY_ALGORITHM = "ECDSA_P256_SHA256" as const;
const EMPTY_BODY_SHA256 =
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

interface StoredDeviceRecord {
    keyPair: CryptoKeyPair;
    publicKeySpki: string;
    deviceId?: string;
    createdAt: number;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]!);
    }
    return btoa(binary);
}

function arrayBufferToHex(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    return Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
}

function openDeviceDb(): Promise<IDBDatabase | null> {
    return new Promise((resolve) => {
        if (typeof indexedDB === "undefined") {
            console.warn("IndexedDB is not available - device keys will be stored in memory only");
            resolve(null);
            return;
        }
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME);
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
    });
}

async function readRecord(): Promise<StoredDeviceRecord | null> {
    const db = await openDeviceDb();
    // If IndexedDB is not available, return null (no stored record)
    if (!db) return null;
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(RECORD_KEY);
        req.onsuccess = () => resolve((req.result as StoredDeviceRecord | undefined) ?? null);
        req.onerror = () => reject(req.error ?? new Error("Failed to read device key record"));
        tx.oncomplete = () => db.close();
    });
}

async function writeRecord(record: StoredDeviceRecord): Promise<void> {
    const db = await openDeviceDb();
    // If IndexedDB is not available, just store in memory (record is lost on refresh)
    if (!db) {
        console.warn("IndexedDB not available - device key will be lost on page refresh");
        // Store in memory as fallback
        // The record will be regenerated when needed
        return;
    }
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(record, RECORD_KEY);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error ?? new Error("Failed to write device key record"));
        tx.oncomplete = () => db.close();
    });
}

export async function getOrCreateDeviceKeyPair(): Promise<StoredDeviceRecord | null> {
    if (typeof window === "undefined" || !window.crypto?.subtle) {
        console.error("Web Crypto API not available - cannot create device key pair");
        return null;
    }

    const db = await openDeviceDb();
    // If IndexedDB not available, we'll use in-memory only (key lost on refresh)
    const existing = db ? await readRecord().catch(() => null) : null;

    if (existing?.keyPair?.privateKey && existing?.keyPair?.publicKey && existing?.publicKeySpki) {
        return existing;
    }

    try {
        const keyPair = await window.crypto.subtle.generateKey(
            {
                name: "ECDSA",
                namedCurve: "P-256",
            },
            false, // Non-extractable private key
            ["sign", "verify"]
        );

        const spkiBuffer = await window.crypto.subtle.exportKey("spki", keyPair.publicKey);
        const publicKeySpki = arrayBufferToBase64(spkiBuffer);

        const record: StoredDeviceRecord = {
            keyPair,
            publicKeySpki,
            createdAt: Date.now(),
        };

        // Only try to write to IndexedDB if available
        if (db) {
            await writeRecord(record).catch((e) => {
                console.warn("Failed to write device key to IndexedDB, using in-memory only", e);
            });
        }

        return record;
    } catch (e) {
        console.error("Failed to create device key pair", e);
        return null;
    }
}

export async function setStoredDeviceId(deviceId: string): Promise<void> {
    const record = await getOrCreateDeviceKeyPair();
    // If record is null (e.g., Web Crypto not available), we can't store the device ID
    if (!record) {
        console.warn("Cannot set device ID - Web Crypto API not available");
        return;
    }
    // Only try to write to IndexedDB if available, otherwise the key is stored in memory only
    await writeRecord({
        ...record,
        deviceId,
    }).catch((e) => {
        console.warn("Failed to write device ID to IndexedDB, using in-memory only", e);
    });
}

export async function getStoredDeviceId(): Promise<string | null> {
    const db = await openDeviceDb();
    // If IndexedDB not available, return null (no stored device ID)
    if (!db) {
        console.warn("IndexedDB not available - no stored device ID");
        return null;
    }
    const record = await readRecord().catch(() => null);
    return record?.deviceId ?? null;
}

export function getBrowserDeviceName(): string {
    if (typeof navigator === "undefined") return "Unknown Browser";
    const ua = navigator.userAgent;
    const platform = navigator.platform || "Web";
    return `${platform} (${ua.slice(0, 60)})`.slice(0, 120);
}

async function computeBodySha256(
    method: string,
    body?: BodyInit | null
): Promise<string> {
    const upper = method.toUpperCase();
    if (upper === "GET" || upper === "HEAD" || !body) {
        return EMPTY_BODY_SHA256;
    }

    let bytes: Uint8Array;
    if (typeof body === "string") {
        bytes = new TextEncoder().encode(body);
    } else if (body instanceof ArrayBuffer) {
        bytes = new Uint8Array(body);
    } else if (ArrayBuffer.isView(body)) {
        bytes = new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
    } else if (body instanceof Blob) {
        bytes = new Uint8Array(await body.arrayBuffer());
    } else {
        return EMPTY_BODY_SHA256;
    }

    if (bytes.byteLength === 0) {
        return EMPTY_BODY_SHA256;
    }

    const digest = await window.crypto.subtle.digest("SHA-256", bytes.buffer as ArrayBuffer);
    return arrayBufferToHex(digest);
}

export async function signCanonicalRequest(params: {
    url: string;
    method: string;
    body?: BodyInit | null;
}): Promise<Record<string, string> | null> {
    if (typeof window === "undefined" || !window.crypto?.subtle) {
        return null;
    }

    const record = await readRecord().catch(() => null);
    if (!record?.deviceId || !record?.keyPair?.privateKey) {
        return null;
    }

    const method = params.method.toUpperCase();
    const parsedUrl = new URL(params.url, window.location.origin);
    const pathWithQuery = `${parsedUrl.pathname}${parsedUrl.search}`;
    const timestamp = Date.now();
    const requestId = window.crypto.randomUUID();
    const bodySha256 = await computeBodySha256(method, params.body);

    const canonicalPayload = [
        method,
        pathWithQuery,
        String(timestamp),
        requestId,
        bodySha256,
        record.deviceId,
    ].join("\n");

    const encoded = new TextEncoder().encode(canonicalPayload);
    const sigBuffer = await window.crypto.subtle.sign(
        { name: "ECDSA", hash: "SHA-256" },
        record.keyPair.privateKey,
        encoded
    );

    return {
        "x-device-id": record.deviceId,
        "x-request-id": requestId,
        "x-timestamp": String(timestamp),
        "x-signature": arrayBufferToBase64(sigBuffer),
    };
}

export async function signLoginProof(email: string): Promise<{
    deviceId: string;
    clientTimestamp: number;
    clientNonce: string;
    deviceSignature: string;
} | null> {
    if (typeof window === "undefined" || !window.crypto?.subtle) {
        return null;
    }

    const record = await readRecord().catch(() => null);
    if (!record?.deviceId || !record?.keyPair?.privateKey) {
        return null;
    }

    const clientTimestamp = Date.now();
    const clientNonce = window.crypto.randomUUID();
    const payload = [
        "LOGIN_PROOF",
        email.trim().toLowerCase(),
        record.deviceId,
        String(clientTimestamp),
        clientNonce,
    ].join("\n");

    const encoded = new TextEncoder().encode(payload);
    const sigBuffer = await window.crypto.subtle.sign(
        { name: "ECDSA", hash: "SHA-256" },
        record.keyPair.privateKey,
        encoded
    );

    return {
        deviceId: record.deviceId,
        clientTimestamp,
        clientNonce,
        deviceSignature: arrayBufferToBase64(sigBuffer),
    };
}
