import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";
import { AUTH_TOKEN_NAME } from "@/server/utils/util.variable";

const [
    { tRPCAuthServices },
    { tRPCAuthRepository: repo },
    { SessionHelper },
    { BcryptHelper },
    { DeviceCryptoHelper },
] = await Promise.all([
    import("./auth.services"),
    import("./auth.repository"),
    import("@/server/utils/util.session"),
    import("@/server/utils/util.bcrypt"),
    import("@/server/utils/util.deviceCrypto"),
]);

const USER_ID = "550e8400-e29b-41d4-a716-446655440000";
const DEVICE_ID = "660e8400-e29b-41d4-a716-446655440001";
const USER_EMAIL = "user@example.test";

const { patch, restore } = createPatcher();
let sessionsCreated = 0;
let warn: ReturnType<typeof spyOn>;

const redisDown = async () => {
    throw new Error("The operation timed out.");
};

const signIn = () =>
    tRPCAuthServices.signIn(
        {
            getCookie: () => undefined,
            token: "",
            authToken: "",
            otpChallengeCookie: "",
            signInOtpCookie: "",
            deviceFingerprint: "a".repeat(64),
            deviceId: "",
            requestId: "",
            timestamp: Date.now(),
            signature: "",
            browserOrigin: "https://app.mylifeos.test",
            apiOrigin: "https://api.mylifeos.test",
            method: "POST",
            pathWithQuery: "/trpc/app.auth.signIn",
            bodySha256: "body-hash",
            userAgent: "test-agent",
            locale: "en",
            ipAddress: "127.0.0.1",
        },
        {
            email: USER_EMAIL,
            password: "password",
            deviceId: DEVICE_ID,
            clientTimestamp: Date.now(),
            clientNonce: "770e8400-e29b-41d4-a716-446655440002",
            deviceSignature: "valid-test-signature",
            deviceName: "Browser",
        },
    );

beforeEach(() => {
    sessionsCreated = 0;
    warn = spyOn(console, "warn").mockImplementation(() => undefined);
    const device = { id: DEVICE_ID, userId: USER_ID, publicKey: "test-public-key" };
    patch(repo, "incrementWithTtl", async () => 1);
    patch(repo, "deleteKey", async () => undefined);
    patch(repo, "findActiveUserWithCredentialsByEmail", async () => ({
        id: USER_ID,
        email: USER_EMAIL,
        userCredentials: { password: "password-hash" },
    }));
    patch(repo, "findTrustedDevice", async () => device);
    patch(repo, "touchTrustedDevice", async () => device);
    patch(repo, "revokeActiveSessionsOfDevice", async () => undefined);
    patch(SessionHelper, "createSession", async () => ({ session: {}, rawToken: `session-${++sessionsCreated}` }));
    patch(BcryptHelper, "bcryptCompare", async () => true);
    patch(DeviceCryptoHelper, "verifyEcdsaP256Signature", async () => true);
    patch(DeviceCryptoHelper, "checkAndRecordLoginNonce", async () => true);
});

afterEach(() => {
    restore();
    warn.mockRestore();
});

describe("trusted-device sign-in when Redis fails", () => {
    it("still signs in when only the rate limit reset fails, and logs one line", async () => {
        patch(repo, "deleteKey", redisDown);

        const result = await signIn();

        expect(result.response.data).toMatchObject({ deviceId: DEVICE_ID });
        expect(result.cookies).toContainEqual(
            expect.objectContaining({ action: "set", name: AUTH_TOKEN_NAME, value: "session-1" }),
        );
        expect(warn.mock.calls).toEqual([
            ["[auth] could not reset the sign-in rate limit: The operation timed out."],
        ]);
    });

    it("refuses the sign-in when the email limit cannot be checked", async () => {
        patch(repo, "incrementWithTtl", redisDown);
        expect(await errorOf(signIn())).toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
        expect(sessionsCreated).toBe(0);
    });

    it("refuses the sign-in when the login nonce cannot be recorded", async () => {
        patch(DeviceCryptoHelper, "checkAndRecordLoginNonce", redisDown);
        expect(await errorOf(signIn())).toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
        expect(sessionsCreated).toBe(0);
    });
});

const OWNER_IP = "203.0.113.1";
const ATTACKER_IP = "198.51.100.7";
/** What a stranger can send: no trusted device. */
const NO_DEVICE = { deviceId: undefined, clientTimestamp: undefined, clientNonce: undefined, deviceSignature: undefined };

/** One request to signIn. `ctx` and `info` replace single fields of a request from the trusted device. */
const signInAs = (ctx: Record<string, unknown> = {}, info: Record<string, unknown> = {}) =>
    tRPCAuthServices.signIn(
        {
            getCookie: () => undefined, token: "", authToken: "", otpChallengeCookie: "", signInOtpCookie: "",
            deviceFingerprint: "a".repeat(64), deviceId: "", requestId: "", timestamp: Date.now(), signature: "",
            browserOrigin: "https://app.mylifeos.test", apiOrigin: "https://api.mylifeos.test", method: "POST",
            pathWithQuery: "/trpc/app.auth.signIn", bodySha256: "body-hash", userAgent: "test-agent", locale: "en",
            ipAddress: OWNER_IP,
            ...ctx,
        } as Parameters<typeof tRPCAuthServices.signIn>[0],
        {
            email: USER_EMAIL, password: "password", deviceId: DEVICE_ID, clientTimestamp: Date.now(),
            clientNonce: crypto.randomUUID(), deviceSignature: "valid-test-signature", deviceName: "Browser",
            ...info,
        },
    );

describe("password hash upgrade on sign-in", () => {
    const OLD_HASH = `$2b$10$${"a".repeat(53)}`;
    const NEW_HASH = `$2b$12$${"b".repeat(53)}`;
    let saved: unknown[][];
    let padded: unknown[][];

    const withStoredHash = (password: string) =>
        patch(repo, "findActiveUserWithCredentialsByEmail", async () => ({ id: USER_ID, email: USER_EMAIL, userCredentials: { password } }));

    beforeEach(() => {
        saved = [];
        padded = [];
        patch(BcryptHelper, "bcryptHash", async () => NEW_HASH);
        patch(BcryptHelper, "padFailedCompare", async (...args: unknown[]) => void padded.push(args));
        patch(repo, "replacePasswordHash", async (...args: unknown[]) => void saved.push(args));
    });

    it("saves a cost-12 hash after a correct password, only if the old hash is still stored", async () => {
        withStoredHash(OLD_HASH);
        expect((await signInAs()).response.data).toMatchObject({ deviceId: DEVICE_ID });
        expect(saved).toEqual([[USER_ID, OLD_HASH, NEW_HASH]]);
    });

    it("does not write anything when the hash is already at cost 12", async () => {
        withStoredHash(NEW_HASH);
        await signInAs();
        expect(saved).toEqual([]);
    });

    it("still signs in when the new hash cannot be saved", async () => {
        withStoredHash(OLD_HASH);
        patch(repo, "replacePasswordHash", async () => { throw new Error("database is down"); });
        expect((await signInAs()).response.data).toMatchObject({ deviceId: DEVICE_ID });
        expect(warn.mock.calls).toEqual([["[auth] could not upgrade a password hash: database is down"]]);
    });

    it("never upgrades after a wrong password, and evens out the time of the old hash", async () => {
        withStoredHash(OLD_HASH);
        patch(BcryptHelper, "bcryptCompare", async () => false);
        expect(await errorOf(signInAs())).toMatchObject({ code: "UNAUTHORIZED" });
        expect(saved).toEqual([]);
        expect(padded).toEqual([["password", OLD_HASH]]);
    });
});

describe("sign-in limits", () => {
    let counters: Map<string, number>;
    let passwordChecks: number;

    beforeEach(() => {
        counters = new Map();
        passwordChecks = 0;
        patch(repo, "incrementWithTtl", async (key: string) => {
            counters.set(key, (counters.get(key) ?? 0) + 1);
            return counters.get(key);
        });
        patch(repo, "deleteKey", async (key: string) => void counters.delete(key));
        patch(BcryptHelper, "bcryptCompare", async (password: string) => {
            passwordChecks++;
            return password === "password";
        });
        // A new device continues with an email code: enough to know the password was accepted.
        patch(tRPCAuthServices, "sendAuthCodeEmail", async () => undefined);
        patch(BcryptHelper, "bcryptHash", async () => "otp-hash");
        patch(repo, "createOtpChallenge", async () => undefined);
        patch(repo, "setOtpChallenge", async () => undefined);
    });

    const codeOf = async (ctx: Record<string, unknown>, info: Record<string, unknown>) =>
        (await errorOf(signInAs(ctx, info)))?.code;

    const wrongTries = async (count: number, ipAddress = ATTACKER_IP, email = USER_EMAIL) => {
        const codes: (string | undefined)[] = [];
        for (let i = 0; i < count; i++) codes.push(await codeOf({ ipAddress }, { ...NO_DEVICE, email, password: "wrong" }));
        return codes;
    };

    const tenThenStopped = [...Array(10).fill("UNAUTHORIZED"), "TOO_MANY_REQUESTS"];

    it("stops one address after 10 wrong tries, without checking the password again", async () => {
        expect(await wrongTries(11)).toEqual(tenThenStopped);
        expect(passwordChecks).toBe(10);
    });

    it("does not lock the owner out when someone else used up their tries (new device)", async () => {
        await wrongTries(50);
        expect((await signInAs({ ipAddress: OWNER_IP }, NO_DEVICE)).response.data).toMatchObject({ requiresOtp: true });
    });

    it("lets a trusted device in even from an address that is stopped", async () => {
        await wrongTries(11, OWNER_IP);
        expect((await signInAs()).response.data).toMatchObject({ deviceId: DEVICE_ID });
        expect(sessionsCreated).toBe(1);
    });

    it("uses the login nonce once, also when the device proof was checked before the password", async () => {
        const nonce = crypto.randomUUID();
        const nonces: unknown[] = [];
        patch(DeviceCryptoHelper, "checkAndRecordLoginNonce", async (_device: string, nonce: string) => {
            const fresh = !nonces.includes(nonce);
            nonces.push(nonce);
            return fresh;
        });
        await wrongTries(11, OWNER_IP);
        await signInAs({}, { clientNonce: nonce });
        expect(nonces).toEqual([nonce]);
    });

    it("stays stopped for a device with a bad signature, a used nonce or no trust", async () => {
        await wrongTries(11, OWNER_IP);
        const checksBefore = passwordChecks;

        patch(DeviceCryptoHelper, "verifyEcdsaP256Signature", async () => false);
        expect(await codeOf({}, {})).toBe("TOO_MANY_REQUESTS");
        patch(DeviceCryptoHelper, "verifyEcdsaP256Signature", async () => true);
        patch(DeviceCryptoHelper, "checkAndRecordLoginNonce", async () => false);
        expect(await codeOf({}, {})).toBe("TOO_MANY_REQUESTS");
        patch(DeviceCryptoHelper, "checkAndRecordLoginNonce", async () => true);
        patch(repo, "findTrustedDevice", async () => null);
        patch(repo, "findTrustedDeviceWithSameKey", async () => null);
        expect(await codeOf({}, {})).toBe("TOO_MANY_REQUESTS");
        expect(passwordChecks).toBe(checksBefore);
    });

    it("limits the tries of a trusted device too (stolen browser)", async () => {
        await wrongTries(11, OWNER_IP);
        const codes: (string | undefined)[] = [];
        for (let i = 0; i < 11; i++) codes.push(await codeOf({}, { password: "wrong" }));
        expect(codes).toEqual(tenThenStopped);
    });

    it("stops guessing spread over many addresses after 30 tries for one account", async () => {
        const codes: (string | undefined)[] = [];
        for (let i = 0; i < 31; i++) codes.push(...(await wrongTries(1, `198.51.100.${i}`)));
        expect(codes).toEqual([...Array(30).fill("UNAUTHORIZED"), "TOO_MANY_REQUESTS"]);
        // The owner's own device still gets in.
        expect((await signInAs()).response.data).toMatchObject({ deviceId: DEVICE_ID });
    });

    it("counts every address of one IPv6 network (/64) as the same visitor", async () => {
        const codes: (string | undefined)[] = [];
        for (let i = 1; i <= 11; i++) codes.push(...(await wrongTries(1, `2001:db8:1:2::${i}`)));
        expect(codes).toEqual(tenThenStopped);
        expect(await wrongTries(1, "2001:db8:1:3::1")).toEqual(["UNAUTHORIZED"]);
    });

    it("answers the same for an email without an account", async () => {
        patch(repo, "findActiveUserWithCredentialsByEmail", async () => null);
        patch(repo, "findTrustedDevice", async () => null);
        patch(repo, "findTrustedDeviceWithSameKey", async () => null);
        expect(await wrongTries(11, ATTACKER_IP, "nobody@example.test")).toEqual(tenThenStopped);
        expect(await codeOf({ ipAddress: ATTACKER_IP }, { email: "nobody@example.test" })).toBe("TOO_MANY_REQUESTS");
    });

    it("starts from zero again after a correct password", async () => {
        await wrongTries(9, OWNER_IP);
        await signInAs({}, NO_DEVICE);
        expect(await wrongTries(10, OWNER_IP)).toEqual(Array(10).fill("UNAUTHORIZED"));
    });

    it("also limits a request without a language", async () => {
        const codes: (string | undefined)[] = [];
        for (let i = 0; i < 11; i++) codes.push(await codeOf({ locale: undefined }, { ...NO_DEVICE, password: "wrong" }));
        expect(codes).toEqual(tenThenStopped);
    });
});

describe("trusted device proof with a real key", () => {
    const toBase64 = (bytes: ArrayBuffer) => Buffer.from(bytes).toString("base64");

    it("accepts the owner's signature and refuses one made with another key", async () => {
        restore(); // the real signature check, with only the outside services replaced below
        const newKey = () => crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
        const [owner, thief] = await Promise.all([newKey(), newKey()]);
        const device = { id: DEVICE_ID, userId: USER_ID, publicKey: toBase64(await crypto.subtle.exportKey("spki", owner.publicKey)) };
        patch(repo, "incrementWithTtl", async (key: string) => (key.includes("signin:device:") ? 1 : 99)); // address is stopped
        patch(repo, "deleteKey", async () => undefined);
        patch(repo, "findActiveUserWithCredentialsByEmail", async () => ({ id: USER_ID, email: USER_EMAIL, userCredentials: { password: "password-hash" } }));
        patch(repo, "findTrustedDevice", async () => device);
        patch(repo, "touchTrustedDevice", async () => device);
        patch(repo, "revokeActiveSessionsOfDevice", async () => undefined);
        patch(SessionHelper, "createSession", async () => ({ session: {}, rawToken: "session" }));
        patch(BcryptHelper, "bcryptCompare", async () => true);
        patch(DeviceCryptoHelper, "checkAndRecordLoginNonce", async () => true);

        const signedBy = async (key: CryptoKeyPair) => {
            const clientTimestamp = Date.now();
            const clientNonce = crypto.randomUUID();
            const payload = DeviceCryptoHelper.buildLoginProofPayload({
                origin: "https://app.mylifeos.test", email: USER_EMAIL, deviceId: DEVICE_ID, timestamp: clientTimestamp, nonce: clientNonce,
            });
            const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key.privateKey, new TextEncoder().encode(payload));
            return { clientTimestamp, clientNonce, deviceSignature: toBase64(signature) };
        };

        expect((await signInAs({}, await signedBy(owner))).response.data).toMatchObject({ deviceId: DEVICE_ID });
        expect(await errorOf(signInAs({}, await signedBy(thief)))).toMatchObject({ code: "TOO_MANY_REQUESTS" });
    });
});
