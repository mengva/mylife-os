import { afterEach, beforeEach, describe, expect, it } from "bun:test";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";
process.env.API_ORIGIN = "https://api.mylifeos.test";
process.env.CORS_ORIGIN = "https://app.mylifeos.test";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [
    { tRPCAuthServices },
    { tRPCAuthRepository: repo },
    { SessionHelper },
    { BcryptHelper },
    { DeviceCryptoHelper },
    { OtpHelper },
    { EmailHelper },
    { AUTH_TOKEN_NAME, REGISTER_TOKEN_NAME },
    { zodValidationRegister },
] = await Promise.all([
    import("./auth.services"),
    import("./auth.repository"),
    import("@/server/utils/util.session"),
    import("@/server/utils/util.bcrypt"),
    import("@/server/utils/util.deviceCrypto"),
    import("@/server/utils/util.otp"),
    import("@/server/utils/util.email"),
    import("@/server/utils/util.variable"),
    import("@/server/packages/schema/auth"),
]);

const CODE = "123456";
const FINGERPRINT = "f".repeat(64);
const INPUT = {
    firstName: "Noy",
    lastName: "Vong",
    email: "New.User@Example.test",
    phone: "02055551234",
    password: "Str0ng!pass",
    confirmPassword: "Str0ng!pass",
};
const DEVICE = { code: CODE, publicKey: "p".repeat(64), publicKeyAlgorithm: "ECDSA_P256_SHA256" as const, deviceName: "Browser" };

// ---------------------------------------------------------------------------
// In-memory stand-ins for Redis, Prisma, mail and crypto
// ---------------------------------------------------------------------------

let patches: Array<() => void> = [];
const replace = (target: object, key: string, value: unknown) => {
    const mutable = target as Record<string, unknown>;
    const original = mutable[key];
    mutable[key] = value;
    patches.push(() => {
        mutable[key] = original;
    });
};

let store: Map<string, unknown>;
let cookies: Record<string, string>;
let sentMail: Array<{ to: string; subject: string; html: string }>;
let taken: { email: boolean; phone: boolean };
let createdUsers: Array<Record<string, unknown>>;

const authContext = () => ({
    getCookie: (name: string) => cookies[name],
    token: "",
    authToken: "",
    otpChallengeCookie: "",
    signInOtpCookie: "",
    deviceFingerprint: FINGERPRINT,
    deviceId: "",
    requestId: "",
    timestamp: Date.now(),
    signature: "",
    browserOrigin: "https://app.mylifeos.test",
    apiOrigin: "https://api.mylifeos.test",
    method: "POST",
    pathWithQuery: "/trpc/app.auth.register",
    bodySha256: "body-hash",
    userAgent: "test-agent",
    locale: "en" as const,
    ipAddress: "127.0.0.1",
});

/** Applies the cookie operations of a service result, like the transport adapters do. */
const applyCookies = (result: { cookies: Array<{ action: string; name: string; value?: string }> }) => {
    for (const op of result.cookies) {
        if (op.action === "set") cookies[op.name] = op.value ?? "";
        else delete cookies[op.name];
    }
};

const errorOf = async (promise: Promise<unknown>) => {
    try {
        await promise;
        return null;
    } catch (error) {
        return error as { code?: string; message?: string };
    }
};

beforeEach(() => {
    patches = [];
    store = new Map();
    cookies = {};
    sentMail = [];
    taken = { email: false, phone: false };
    createdUsers = [];
    process.env.PUBLIC_REGISTRATION = "true";

    const counter = (key: string) => {
        const next = ((store.get(key) as number) ?? 0) + 1;
        store.set(key, next);
        return next;
    };

    replace(repo, "incrementWithTtl", async (key: string) => counter(key));
    replace(repo, "getRegisterSession", async (token: string) => store.get(`session:${token}`) ?? null);
    replace(repo, "setRegisterSession", async (token: string, session: unknown) => void store.set(`session:${token}`, session));
    replace(repo, "deleteRegisterSession", async (token: string) => void store.delete(`session:${token}`));
    replace(repo, "getRegisterOtp", async (emailHash: string) => store.get(`otp:${emailHash}`) ?? null);
    replace(repo, "setRegisterOtp", async (emailHash: string, record: unknown) => void store.set(`otp:${emailHash}`, record));
    replace(repo, "deleteRegisterOtp", async (emailHash: string) => (store.delete(`otp:${emailHash}`) ? 1 : 0));
    replace(repo, "incrementRegisterAttempts", async (emailHash: string) => counter(`attempts:${emailHash}`));
    replace(repo, "deleteRegisterAttempts", async (emailHash: string) => void store.delete(`attempts:${emailHash}`));
    replace(repo, "findTakenUserFields", async () => taken);
    replace(repo, "createSelfRegisteredUser", async (data: Record<string, unknown>) => {
        createdUsers.push(data);
        return { id: "new-user-id", email: data.email, role: "USER" };
    });
    replace(repo, "registerTrustedDevice", async () => ({ id: "new-device-id" }));
    replace(repo, "revokeActiveSessionsOfDevice", async () => undefined);
    replace(SessionHelper, "createSession", async () => ({ session: {}, rawToken: "new-session-token" }));
    replace(BcryptHelper, "bcryptHash", async (value: string) => `hash:${value}`);
    replace(BcryptHelper, "bcryptCompare", async (value: string, hash: string) => hash === `hash:${value}`);
    replace(DeviceCryptoHelper, "isValidSpkiPublicKey", async () => true);
    replace(OtpHelper, "generateSecureOtp", () => CODE);
    replace(EmailHelper, "transporter", () => ({ sendMail: async (mail: never) => void sentMail.push(mail) }));
    // Skip the anti-timing delay in tests
    replace(tRPCAuthServices, "padResponseTime", async () => undefined);
});

afterEach(() => {
    for (const restore of patches.reverse()) restore();
    delete process.env.PUBLIC_REGISTRATION;
});

// ---------------------------------------------------------------------------

describe("self-registration", () => {
    it("never accepts a role from the request", () => {
        const parsed = zodValidationRegister.parse({ ...INPUT, role: "SUPER_ADMIN" });
        expect("role" in parsed).toBe(false);
    });

    it("emails a code, then creates a USER account and signs it in on this device", async () => {
        const sent = await tRPCAuthServices.register(authContext(), zodValidationRegister.parse(INPUT));
        applyCookies(sent);

        expect(sent.response.success).toBe(true);
        expect(cookies[REGISTER_TOKEN_NAME]).toBeTruthy();
        expect(sentMail).toHaveLength(1);
        expect(sentMail[0]!.to).toBe("new.user@example.test");
        expect(sentMail[0]!.html).toContain(CODE);

        // Nothing in the database before the code
        expect(createdUsers).toHaveLength(0);
        const session = [...store.entries()].find(([key]) => key.startsWith("session:"))?.[1] as Record<string, unknown>;
        expect(session.passwordHash).toBe(`hash:${INPUT.password}`);
        expect(JSON.stringify(session)).not.toContain(`"${INPUT.password}"`);

        const verified = await tRPCAuthServices.verifyRegister(authContext(), DEVICE);
        applyCookies(verified);

        expect(verified.response.success).toBe(true);
        expect(verified.response.data).toMatchObject({ deviceId: "new-device-id" });
        expect(createdUsers).toHaveLength(1);
        expect(createdUsers[0]).toEqual({
            firstName: "Noy",
            lastName: "Vong",
            email: "new.user@example.test",
            phone: "+8562055551234", // normalized by the shared phone schema
            passwordHash: `hash:${INPUT.password}`,
        });
        expect(cookies[AUTH_TOKEN_NAME]).toBe("new-session-token");
        expect(cookies[REGISTER_TOKEN_NAME]).toBeUndefined();

        // The code is used up
        cookies[REGISTER_TOKEN_NAME] = "reused";
        expect((await errorOf(tRPCAuthServices.verifyRegister(authContext(), DEVICE)))?.code).toBe("UNAUTHORIZED");
    });

    it("follows \"Remember me\": remembered by default, a browser-session cookie when not ticked", async () => {
        const persistent: Array<boolean | undefined> = [];
        replace(SessionHelper, "createSession", async (params: { isPersistent?: boolean }) => {
            persistent.push(params.isPersistent);
            return { session: {}, rawToken: "new-session-token" };
        });
        const authCookieOf = (result: { cookies: Array<{ action: string; name: string; maxAge?: number }> }) =>
            result.cookies.find((op) => op.action === "set" && op.name === AUTH_TOKEN_NAME);

        // Not sent (older client): the long session, cookie kept for 30 days.
        applyCookies(await tRPCAuthServices.register(authContext(), zodValidationRegister.parse(INPUT)));
        const remembered = await tRPCAuthServices.verifyRegister(authContext(), DEVICE);
        expect(persistent[0]).toBe(true);
        expect(authCookieOf(remembered)?.maxAge).toBe(30 * 24 * 60 * 60);

        // Not ticked: short session, cookie ends with the browser.
        applyCookies(await tRPCAuthServices.register(authContext(), zodValidationRegister.parse(INPUT)));
        const notRemembered = await tRPCAuthServices.verifyRegister(authContext(), { ...DEVICE, rememberMe: false });
        expect(persistent[1]).toBe(false);
        expect(authCookieOf(notRemembered)).toBeDefined();
        expect(authCookieOf(notRemembered)?.maxAge).toBeUndefined();
    });

    it("answers the same for an email that already has an account, but never creates one", async () => {
        taken = { email: true, phone: false };

        const sent = await tRPCAuthServices.register(authContext(), zodValidationRegister.parse(INPUT));
        applyCookies(sent);

        expect(sent.response.success).toBe(true);
        expect(cookies[REGISTER_TOKEN_NAME]).toBeTruthy();
        // The owner gets a notice, never a code
        expect(sentMail).toHaveLength(1);
        expect(sentMail[0]!.subject).toContain("already have an account");
        expect(sentMail[0]!.html).not.toContain(CODE);

        const error = await errorOf(tRPCAuthServices.verifyRegister(authContext(), DEVICE));
        expect(error?.code).toBe("UNAUTHORIZED");
        expect(createdUsers).toHaveLength(0);
    });

    it("tells a proven email owner that the phone is taken, and ends the pending registration", async () => {
        applyCookies(await tRPCAuthServices.register(authContext(), zodValidationRegister.parse(INPUT)));
        taken = { email: false, phone: true };

        const error = await errorOf(tRPCAuthServices.verifyRegister(authContext(), DEVICE));
        expect(error?.code).toBe("CONFLICT");
        expect(error?.message).toContain("phone");
        expect(createdUsers).toHaveLength(0);
    });

    it("locks the code after too many wrong attempts", async () => {
        applyCookies(await tRPCAuthServices.register(authContext(), zodValidationRegister.parse(INPUT)));

        for (let i = 0; i < 5; i++) {
            const error = await errorOf(tRPCAuthServices.verifyRegister(authContext(), { ...DEVICE, code: "000000" }));
            expect(error?.code).toBe("UNAUTHORIZED");
        }
        // The right code no longer works
        expect((await errorOf(tRPCAuthServices.verifyRegister(authContext(), DEVICE)))?.code).toBe("UNAUTHORIZED");
        expect(createdUsers).toHaveLength(0);
    });

    it("refuses a pending registration from another device", async () => {
        applyCookies(await tRPCAuthServices.register(authContext(), zodValidationRegister.parse(INPUT)));
        const other = { ...authContext(), deviceFingerprint: "e".repeat(64) };

        expect((await errorOf(tRPCAuthServices.verifyRegister(other, DEVICE)))?.code).toBe("UNAUTHORIZED");
        expect(createdUsers).toHaveLength(0);
    });

    it("waits for the cooldown before resending", async () => {
        applyCookies(await tRPCAuthServices.register(authContext(), zodValidationRegister.parse(INPUT)));
        expect((await errorOf(tRPCAuthServices.resendRegisterCode(authContext())))?.code).toBe("TOO_MANY_REQUESTS");
    });

    it("is closed when PUBLIC_REGISTRATION=false", async () => {
        process.env.PUBLIC_REGISTRATION = "false";

        expect(tRPCAuthServices.registrationStatus()).toEqual({ open: false });
        const error = await errorOf(tRPCAuthServices.register(authContext(), zodValidationRegister.parse(INPUT)));
        expect(error?.code).toBe("FORBIDDEN");
        expect(sentMail).toHaveLength(0);

        // A code sent before closing cannot be used after
        process.env.PUBLIC_REGISTRATION = "true";
        applyCookies(await tRPCAuthServices.register(authContext(), zodValidationRegister.parse(INPUT)));
        process.env.PUBLIC_REGISTRATION = "false";
        expect((await errorOf(tRPCAuthServices.verifyRegister(authContext(), DEVICE)))?.code).toBe("FORBIDDEN");
        expect(createdUsers).toHaveLength(0);
    });

    it("is open by default", () => {
        delete process.env.PUBLIC_REGISTRATION;
        expect(tRPCAuthServices.registrationStatus()).toEqual({ open: true });
    });
});
