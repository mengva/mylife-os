import { afterEach, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import { prisma } from "@/server/config/config.db";
import { getAuthMiddlewareMessage } from "@/server/locales/auth/locale.auth.middleware";
import { UserAuthMiddlewareHelper, type RequireAuthParams } from "./util.authMiiddleware";
import { DeviceCryptoHelper, EMPTY_BODY_SHA256, TIMESTAMP_TOLERANCE_MS } from "./util.deviceCrypto";
import { SessionHelper } from "./util.session";
import { createPatcher, errorOf } from "./util.testHelpers";

// The real requireAuth with real keys and signatures. Only the saved session and Redis are replaced.

const DEVICE = "550e8400-e29b-41d4-a716-446655440000";
const OTHER_DEVICE = "550e8400-e29b-41d4-a716-446655440001";
const FINGERPRINT = "a".repeat(64);
const TOKEN = "raw-token";
const ORIGIN = "https://api.mylifeos.test";
const HOUR = 60 * 60 * 1000;

interface Key {
    privateKey: CryptoKey;
    publicKey: string;
}

const createKey = async (): Promise<Key> => {
    const pair = await globalThis.crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
    const spki = await globalThis.crypto.subtle.exportKey("spki", pair.publicKey);
    return { privateKey: pair.privateKey, publicKey: Buffer.from(spki).toString("base64") };
};

let ownKey: Key;
let strangersKey: Key;

const { patch, restore } = createPatcher();
let usedRequestIds: Set<string>;
let touched: string[];
let lookedUp: string[];

/** The session as the database has it; each test changes what it is about. */
const saveSession = (changes: { session?: object; device?: object | null; user?: object | null } = {}) => {
    const now = Date.now();
    const row = {
        id: "session-1",
        deviceId: DEVICE,
        isPersistent: true,
        createdAt: new Date(now - HOUR),
        expiresAt: new Date(now + 29.9 * 24 * HOUR),
        revokedAt: null,
        ...changes.session,
        device: changes.device === null ? null : {
            id: DEVICE, isTrusted: true, revokedAt: null, publicKey: ownKey.publicKey, deviceFingerprint: FINGERPRINT, ...changes.device,
        },
        user: changes.user === null ? null : { id: "user-1", role: "USER", isActive: true, deletedAt: null, ...changes.user },
    };
    patch(prisma.userSession, "findUnique", async ({ where }: { where: { tokenHash: string } }) => {
        lookedUp.push(where.tokenHash);
        return where.tokenHash === SessionHelper.hashSessionToken(TOKEN) ? row : null;
    });
};

const signedRequest = async (changes: Partial<RequireAuthParams> = {}, key: Key = ownKey): Promise<RequireAuthParams> => {
    const request = {
        token: TOKEN,
        deviceFingerprint: FINGERPRINT,
        deviceId: DEVICE,
        requestId: crypto.randomUUID(),
        timestamp: String(Date.now()),
        origin: ORIGIN,
        method: "POST",
        pathWithQuery: "/api/v1/trpc/app.finance.transactions.create",
        bodySha256: EMPTY_BODY_SHA256,
        userAgent: "test-agent",
        locale: "en" as const,
        ...changes,
    };
    const signature = await globalThis.crypto.subtle.sign(
        { name: "ECDSA", hash: "SHA-256" },
        key.privateKey,
        new TextEncoder().encode(DeviceCryptoHelper.buildCanonicalPayload(request))
    );
    return { ...request, signature: Buffer.from(signature).toString("base64") };
};

const requireAuth = (request: RequireAuthParams) => UserAuthMiddlewareHelper.requireAuth(request);

type MessageKey = Parameters<typeof getAuthMiddlewareMessage>[1];
const expectRefused = async (request: RequireAuthParams, message: MessageKey, code = "UNAUTHORIZED") => {
    expect(await errorOf(requireAuth(request))).toMatchObject({ code, message: getAuthMiddlewareMessage(request.locale, message) });
    // A refused request does not keep the session alive.
    expect(touched).toEqual([]);
};

beforeAll(async () => {
    [ownKey, strangersKey] = await Promise.all([createKey(), createKey()]);
});

beforeEach(() => {
    usedRequestIds = new Set();
    touched = [];
    lookedUp = [];
    patch(DeviceCryptoHelper, "claimOnce", async (key: string) => {
        if (usedRequestIds.has(key)) return false;
        usedRequestIds.add(key);
        return true;
    });
    patch(SessionHelper, "touchSessionAndDevice", async (sessionId: string) => {
        touched.push(sessionId);
    });
    saveSession();
});

afterEach(restore);

describe("requireAuth: a correct request", () => {
    it("says who is calling, from the saved session, and marks the session as used", async () => {
        expect(await requireAuth(await signedRequest())).toEqual({
            userId: "user-1", role: "USER", deviceId: DEVICE, sessionId: "session-1", deviceFingerprint: FINGERPRINT,
        });
        expect(touched).toEqual(["session-1"]);
    });
});

describe("requireAuth: the signature", () => {
    it("refuses a stolen cookie: the request is signed by another key", async () => {
        await expectRefused(await signedRequest({}, strangersKey), "deviceNotTrusted");
    });

    const changes: [string, Partial<RequireAuthParams>][] = [
        ["method", { method: "GET" }],
        ["path", { pathWithQuery: "/api/v1/trpc/app.finance.transactions.delete" }],
        ["body", { bodySha256: "b".repeat(64) }],
        ["request id", { requestId: "660e8400-e29b-41d4-a716-446655440002" }],
        ["time", { timestamp: String(Date.now() - 5_000) }],
        ["API origin", { origin: "https://other.mylifeos.test" }],
    ];
    for (const [name, change] of changes) {
        it(`refuses a request whose ${name} was changed after it was signed`, async () => {
            await expectRefused({ ...(await signedRequest()), ...change }, "deviceNotTrusted");
        });
    }

    it("refuses a signature that is not one", async () => {
        await expectRefused({ ...(await signedRequest()), signature: "signature" }, "deviceNotTrusted");
    });

    it("does not use up the request id of the owner when the signature is wrong", async () => {
        const request = await signedRequest();
        const forged = await signedRequest({ requestId: request.requestId }, strangersKey);
        await expectRefused(forged, "deviceNotTrusted");
        expect((await requireAuth(request)).userId).toBe("user-1");
    });
});

describe("requireAuth: a request sent again", () => {
    it("is refused, although its signature is right", async () => {
        const request = await signedRequest();
        await requireAuth(request);
        touched = [];
        await expectRefused(request, "invalidOrExpiredToken");
    });

    it("is refused when it is too old or from the future, before the database is asked", async () => {
        const at = (offset: number) => signedRequest({ timestamp: String(Date.now() + offset) });
        await expectRefused(await at(-TIMESTAMP_TOLERANCE_MS - 5_000), "invalidOrExpiredToken");
        await expectRefused(await at(TIMESTAMP_TOLERANCE_MS + 5_000), "invalidOrExpiredToken");
        await expectRefused({ ...(await signedRequest()), timestamp: "soon" }, "invalidOrExpiredToken");
        expect(lookedUp).toEqual([]);
    });
});

describe("requireAuth: what must be sent", () => {
    it("refuses a request without the session cookie", async () => {
        await expectRefused({ ...(await signedRequest()), token: "" }, "tokenMissing");
    });

    it("refuses a cookie alone: every part of the proof is needed", async () => {
        for (const missing of ["deviceId", "requestId", "timestamp", "signature"] as const) {
            await expectRefused({ ...(await signedRequest()), [missing]: "" }, "deviceNotTrusted");
        }
        expect(lookedUp).toEqual([]);
    });
});

describe("requireAuth: the session", () => {
    it("refuses an unknown one, and one that was ended or is too old", async () => {
        await expectRefused(await signedRequest({ token: "another-token" }), "invalidOrExpiredToken");
        const past = new Date(Date.now() - HOUR);
        for (const session of [{ revokedAt: past }, { expiresAt: past }]) {
            saveSession({ session });
            await expectRefused(await signedRequest(), "invalidOrExpiredToken");
        }
    });
});

describe("requireAuth: the device", () => {
    const refused: [string, object | null][] = [
        ["was removed", { revokedAt: new Date() }],
        ["is not trusted", { isTrusted: false }],
        ["has no key", { publicKey: null }],
        ["has no fingerprint", { deviceFingerprint: null }],
        ["does not exist any more", null],
    ];
    for (const [name, device] of refused) {
        it(`refuses one that ${name}, also with a right signature`, async () => {
            saveSession({ device });
            await expectRefused(await signedRequest(), "deviceNotTrusted");
        });
    }

    it("refuses a session that belongs to another device", async () => {
        await expectRefused(await signedRequest({ deviceId: OTHER_DEVICE }), "deviceNotTrusted");
        // Signed for the right device, but sent with the id of another one.
        await expectRefused({ ...(await signedRequest()), deviceId: OTHER_DEVICE }, "deviceNotTrusted");
        saveSession({ session: { deviceId: OTHER_DEVICE } });
        await expectRefused(await signedRequest(), "deviceNotTrusted");
    });

    it("refuses another fingerprint, or none", async () => {
        await expectRefused(await signedRequest({ deviceFingerprint: "b".repeat(64) }), "deviceMismatchSession");
        await expectRefused(await signedRequest({ deviceFingerprint: undefined }), "deviceMismatchSession");
    });
});

describe("requireAuth: the account", () => {
    it("refuses one that was switched off or deleted", async () => {
        for (const user of [{ isActive: false }, { deletedAt: new Date() }, null]) {
            saveSession({ user });
            await expectRefused(await signedRequest(), "accountGone", "NOT_FOUND");
        }
    });

    it("does not tell someone without the key that the account is switched off", async () => {
        saveSession({ user: { isActive: false } });
        await expectRefused(await signedRequest({}, strangersKey), "deviceNotTrusted");
    });
});

it("requireAuth answers in the user's language", async () => {
    await expectRefused(await signedRequest({ locale: "lo" }, strangersKey), "deviceNotTrusted");
    expect(getAuthMiddlewareMessage("lo", "deviceNotTrusted")).not.toBe(getAuthMiddlewareMessage("en", "deviceNotTrusted"));
});
