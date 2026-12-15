
"use client";

const DB_NAME = "mylifeos_device_auth";
const DB_VERSION = 1;
const STORE_NAME = "device_keys";
const RECORD_KEY = "current_device";

export const PUBLIC_KEY_ALGORITHM = "ECDSA_P256_SHA256" as const;

const EMPTY_BODY_SHA256 =
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

const REQUEST_SIGNATURE_VERSION = "MYLIFEOS_DEVICE_REQUEST_V1";
const LOGIN_SIGNATURE_VERSION = "MYLIFEOS_LOGIN_PROOF_V1";

export interface StoredDeviceRecord {
    keyPair: CryptoKeyPair;
    publicKeySpki: string;
    deviceId?: string;
    createdAt: number;
}

// Prevent duplicated Key Pair creation in the same browser tab.
let creationPromise: Promise<StoredDeviceRecord | null> | null = null;

/**
 * Convert ArrayBuffer to Base64.
 */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);

    let binary = "";

    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]!);
    }

    return btoa(binary);
}

/**
 * Convert ArrayBuffer to hexadecimal.
 */
function arrayBufferToHex(buffer: ArrayBuffer): string {
    return Array.from(new Uint8Array(buffer))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
}

/**
 * Check whether the stored record has usable keys.
 */
function isValidRecord(
    value: unknown
): value is StoredDeviceRecord {
    if (!value || typeof value !== "object") {
        return false;
    }

    const record = value as StoredDeviceRecord;

    return Boolean(
        record.keyPair?.privateKey &&
        record.keyPair?.publicKey &&
        record.publicKeySpki
    );
}

/**
 * Open IndexedDB.
 */
function openDeviceDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === "undefined") {
            reject(new Error("IndexedDB is not available"));
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = () => {
            const db = request.result;

            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME);
            }
        };

        request.onsuccess = () => {
            const db = request.result;

            // Close outdated connections when database version changes.
            db.onversionchange = () => db.close();

            resolve(db);
        };

        request.onerror = () => {
            reject(
                request.error ??
                new Error("Failed to open IndexedDB")
            );
        };
    });
}

/**
 * Read the stored record using an existing DB connection.
 */
function readRecordFromDb(
    db: IDBDatabase
): Promise<StoredDeviceRecord | null> {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const request = store.get(RECORD_KEY);

        let result: StoredDeviceRecord | null = null;

        request.onsuccess = () => {
            result =
                (request.result as StoredDeviceRecord | undefined) ??
                null;
        };

        tx.oncomplete = () => resolve(result);

        tx.onerror = () => {
            reject(
                tx.error ??
                new Error("Failed to read device key record")
            );
        };

        tx.onabort = () => {
            reject(
                tx.error ??
                new Error("Device key read transaction aborted")
            );
        };
    });
}

/**
 * Read a stored device record.
 */
async function readRecord(): Promise<StoredDeviceRecord | null> {
    const db = await openDeviceDb();

    try {
        return await readRecordFromDb(db);
    } finally {
        db.close();
    }
}

/**
 * Write a record using an existing DB connection.
 */
function writeRecordToDb(
    db: IDBDatabase,
    record: StoredDeviceRecord
): Promise<void> {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);

        store.put(record, RECORD_KEY);

        tx.oncomplete = () => resolve();

        tx.onerror = () => {
            reject(
                tx.error ??
                new Error("Failed to write device key record")
            );
        };

        tx.onabort = () => {
            reject(
                tx.error ??
                new Error("Device key write transaction aborted")
            );
        };
    });
}

/**
 * Atomically save a newly generated record only when no valid record exists.
 *
 * IndexedDB serializes readwrite transactions for the same object store.
 * This also protects against duplicate Key Pair creation across browser tabs.
 */
function saveCandidateIfAbsent(
    db: IDBDatabase,
    candidate: StoredDeviceRecord
): Promise<StoredDeviceRecord> {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);

        const request = store.get(RECORD_KEY);

        let selectedRecord: StoredDeviceRecord | null = null;

        request.onsuccess = () => {
            const existing = request.result;

            if (isValidRecord(existing)) {
                selectedRecord = existing;
                return;
            }

            selectedRecord = candidate;
            store.put(candidate, RECORD_KEY);
        };

        tx.oncomplete = () => {
            if (!selectedRecord) {
                reject(
                    new Error("Unable to select a device key record")
                );
                return;
            }

            resolve(selectedRecord);
        };

        tx.onerror = () => {
            reject(
                tx.error ??
                new Error("Failed to save device key")
            );
        };

        tx.onabort = () => {
            reject(
                tx.error ??
                new Error("Device key transaction aborted")
            );
        };
    });
}

/**
 * Create a new ECDSA P-256 Key Pair.
 */
async function generateDeviceRecord(): Promise<StoredDeviceRecord> {
    const keyPair = await window.crypto.subtle.generateKey(
        {
            name: "ECDSA",
            namedCurve: "P-256",
        },
        false, // Private Key is non-extractable.
        ["sign", "verify"]
    );

    // Public Key remains exportable.
    const publicKeyBuffer = await window.crypto.subtle.exportKey(
        "spki",
        keyPair.publicKey
    );

    return {
        keyPair,
        publicKeySpki: arrayBufferToBase64(publicKeyBuffer),
        createdAt: Date.now(),
    };
}

/**
 * Internal Key Pair creation.
 */
async function createDeviceRecord(): Promise<StoredDeviceRecord | null> {
    let db: IDBDatabase | null = null;

    try {
        if (
            typeof window === "undefined" ||
            !window.crypto?.subtle
        ) {
            throw new Error("Web Crypto API is not available");
        }

        // Require persistent storage for trusted-device authentication.
        db = await openDeviceDb();

        // Reuse an existing valid record.
        const existing = await readRecordFromDb(db);

        if (isValidRecord(existing)) {
            return existing;
        }

        // Create a candidate Key Pair.
        const candidate = await generateDeviceRecord();

        // Atomically check and save.
        // Another tab may have created a record while this tab
        // was generating its Key Pair.
        return await saveCandidateIfAbsent(db, candidate);
    } catch (error) {
        console.error("Failed to create device key record:", error);
        return null;
    } finally {
        db?.close();
    }
}

/**
 * Get an existing Key Pair or create a new one.
 */
export function getOrCreateDeviceKeyPair():
    Promise<StoredDeviceRecord | null> {
    if (
        typeof window === "undefined" ||
        !window.crypto?.subtle
    ) {
        return Promise.resolve(null);
    }

    // Return the same Promise to concurrent callers in this tab.
    if (creationPromise) {
        return creationPromise;
    }

    creationPromise = createDeviceRecord().finally(() => {
        creationPromise = null;
    });

    return creationPromise;
}

/**
 * Save the Device ID received from Backend.
 *
 * Does not create a new Key Pair when no existing record is found.
 */
export async function setStoredDeviceId(
    deviceId: string
): Promise<void> {
    if (!deviceId.trim()) {
        throw new Error("Device ID cannot be empty");
    }

    const db = await openDeviceDb();

    try {
        const record = await readRecordFromDb(db);

        if (!isValidRecord(record)) {
            throw new Error(
                "Cannot store Device ID because no valid Key Pair exists"
            );
        }

        await writeRecordToDb(db, {
            ...record,
            deviceId,
        });
    } finally {
        db.close();
    }
}

/**
 * Get the stored Device ID.
 */
export async function getStoredDeviceId(): Promise<string | null> {
    try {
        const record = await readRecord();

        if (!isValidRecord(record)) {
            return null;
        }

        return record.deviceId ?? null;
    } catch (error) {
        console.warn("Failed to read stored Device ID:", error);
        return null;
    }
}

/**
 * Get a display name for the current browser.
 */
export function getBrowserDeviceName(): string {
    if (typeof navigator === "undefined") {
        return "Unknown Browser";
    }

    const ua = navigator.userAgent;
    const platform = navigator.platform || "Web";

    return `${platform} (${ua.slice(0, 60)})`.slice(0, 120);
}

/**
 * Compute SHA-256 of supported Request Body types.
 *
 * FormData and ReadableStream are intentionally rejected because
 * their transmitted bytes cannot safely be assumed to match a
 * simple client-side serialization.
 */
async function computeBodySha256(
    method: string,
    body?: BodyInit | null
): Promise<string> {
    const upperMethod = method.toUpperCase();

    if (upperMethod === "GET" || upperMethod === "HEAD" || !body) {
        return EMPTY_BODY_SHA256;
    }

    let bytes: Uint8Array;

    if (typeof body === "string") {
        bytes = new TextEncoder().encode(body);
    } else if (
        typeof URLSearchParams !== "undefined" &&
        body instanceof URLSearchParams
    ) {
        bytes = new TextEncoder().encode(body.toString());
    } else if (
        typeof Blob !== "undefined" &&
        body instanceof Blob
    ) {
        bytes = new Uint8Array(await body.arrayBuffer());
    } else if (body instanceof ArrayBuffer) {
        bytes = new Uint8Array(body);
    } else if (ArrayBuffer.isView(body)) {
        const view = body as ArrayBufferView;

        const viewBytes = new Uint8Array(
            view.buffer as ArrayBuffer,
            view.byteOffset,
            view.byteLength
        );

        // Copy only the bytes represented by this view.
        bytes = new Uint8Array(viewBytes);
    } else {
        throw new Error(
            "Unsupported Request Body type for device signing"
        );
    }

    if (bytes.byteLength === 0) {
        return EMPTY_BODY_SHA256;
    }

    // Create a standalone ArrayBuffer for Web Crypto.
    const stableBytes = new Uint8Array(bytes.byteLength);
    stableBytes.set(bytes);

    const digest = await window.crypto.subtle.digest(
        "SHA-256",
        stableBytes.buffer
    );

    return arrayBufferToHex(digest);
}

/**
 * Sign an API request using the registered Device Private Key.
 */
export async function signCanonicalRequest(params: {
    url: string;
    method: string;
    body?: BodyInit | null;
    apiOrigin?: string;
}): Promise<Record<string, string> | null> {
    if (
        typeof window === "undefined" ||
        !window.crypto?.subtle
    ) {
        return null;
    }

    let record: StoredDeviceRecord | null;

    try {
        record = await readRecord();
    } catch {
        return null;
    }

    if (
        !isValidRecord(record) ||
        !record.deviceId ||
        !record.keyPair.privateKey
    ) {
        return null;
    }

    try {
        const method = params.method.toUpperCase();

        // Use provided apiOrigin, fall back to parsing from URL, then fallback to window.location.origin
        const apiOrigin = params.apiOrigin || new URL(params.url).origin || (typeof window !== "undefined" && window.location.origin);

        const parsedUrl = new URL(params.url, apiOrigin);

        const pathWithQuery =
            `${parsedUrl.pathname}${parsedUrl.search}`;

        const timestamp = Date.now();
        const requestId = window.crypto.randomUUID();

        const bodySha256 = await computeBodySha256(
            method,
            params.body
        );

        // The Backend MUST reconstruct these fields in exactly
        // the same order and format before verifying the signature.
        const canonicalPayload = [
            REQUEST_SIGNATURE_VERSION,
            apiOrigin,
            method,
            pathWithQuery,
            String(timestamp),
            requestId,
            bodySha256,
            record.deviceId,
        ].join("\n");

        const encoded = new TextEncoder().encode(canonicalPayload);

        const signatureBuffer = await window.crypto.subtle.sign(
            {
                name: "ECDSA",
                hash: "SHA-256",
            },
            record.keyPair.privateKey,
            encoded
        );

        return {
            "x-device-id": record.deviceId,
            "x-request-id": requestId,
            "x-timestamp": String(timestamp),
            "x-signature-algorithm": PUBLIC_KEY_ALGORITHM,
            "x-signature": arrayBufferToBase64(signatureBuffer),
        };
    } catch (error) {
        console.warn("Failed to sign API request:", error);
        return null;
    }
}

/**
 * Sign a Login Proof using the registered Device Private Key.
 */
export async function signLoginProof(
    email: string
): Promise<{
    deviceId: string;
    clientTimestamp: number;
    clientNonce: string;
    deviceSignature: string;
} | null> {
    if (
        typeof window === "undefined" ||
        !window.crypto?.subtle
    ) {
        return null;
    }

    try {
        const record = await readRecord();

        if (
            !isValidRecord(record) ||
            !record.deviceId ||
            !record.keyPair.privateKey
        ) {
            return null;
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedEmail) {
            return null;
        }

        const clientTimestamp = Date.now();
        const clientNonce = window.crypto.randomUUID();

        const payload = [
            LOGIN_SIGNATURE_VERSION,
            window.location.origin,
            normalizedEmail,
            record.deviceId,
            String(clientTimestamp),
            clientNonce,
        ].join("\n");

        const encoded = new TextEncoder().encode(payload);

        const signatureBuffer = await window.crypto.subtle.sign(
            {
                name: "ECDSA",
                hash: "SHA-256",
            },
            record.keyPair.privateKey,
            encoded
        );

        return {
            deviceId: record.deviceId,
            clientTimestamp,
            clientNonce,
            deviceSignature: arrayBufferToBase64(signatureBuffer),
        };
    } catch (error) {
        console.warn("Failed to create Login Proof:", error);
        return null;
    }
}
