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
    { AuthError },
    { t },
    { tRPCAuthController },
    { restAuthController },
    { fetchRequestHandler },
    { Hono },
    { prisma },
] = await Promise.all([
    import("./auth.services"),
    import("./auth.repository"),
    import("@/server/utils/util.session"),
    import("@/server/utils/util.bcrypt"),
    import("@/server/utils/util.deviceCrypto"),
    import("@/server/utils/util.otp"),
    import("@/server/utils/util.email"),
    import("@/server/utils/util.variable"),
    import("@workspace/shared/schema/auth"),
    import("./core/error/auth.error"),
    import("@/server/server/trpc/trpc.procedures"),
    import("./trpc/auth.controller"),
    import("./rest/auth.controller"),
    import("@trpc/server/adapters/fetch"),
    import("hono"),
    import("@/server/config/config.db"),
]);

const CODE = "123456";
const FINGERPRINT = "f".repeat(64);
const INPUT = {
    firstName: "Noy",
    lastName: "Vong",
    email: "New.User@Example.test",
    phone: "02055551234",
    password: "Str0ng!pass1",
    confirmPassword: "Str0ng!pass1",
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
let takenLookups: Array<{ email: string; phone: string }>;
let createdUsers: Array<Record<string, unknown>>;

const authContext = (jar: Record<string, string> = cookies) => ({
    getCookie: (name: string) => jar[name],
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
const applyCookies = (
    result: { cookies: Array<{ action: string; name: string; value?: string }> },
    jar: Record<string, string> = cookies
) => {
    for (const op of result.cookies) {
        if (op.action === "set") jar[op.name] = op.value ?? "";
        else delete jar[op.name];
    }
};

const errorOf = async (promise: Promise<unknown>) => {
    try {
        await promise;
        return null;
    } catch (error) {
        return error as { code?: string; message?: string; fieldErrors?: Record<string, string> };
    }
};

/** Pending registrations or codes in the fake Redis (rate-limit counters are not counted). */
const pendingKeys = () => [...store.keys()].filter((key) => key.startsWith("session:") || key.startsWith("otp:"));

const EMAIL_REGISTERED = "This email address is already registered.";
const PHONE_REGISTERED = "This phone number is already registered.";

beforeEach(() => {
    patches = [];
    store = new Map();
    cookies = {};
    sentMail = [];
    taken = { email: false, phone: false };
    takenLookups = [];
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
    replace(repo, "findTakenUserFields", async (email: string, phone: string) => {
        takenLookups.push({ email, phone });
        return taken;
    });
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
    it("counts registrations of one IPv6 network (/64) together, and other networks apart", async () => {
        const countsFrom = async (ipAddress: string) => {
            await tRPCAuthServices.register({ ...authContext(), ipAddress }, zodValidationRegister.parse(INPUT));
            return [...store].filter(([key]) => key.includes("register_ip:")).map(([, count]) => count);
        };
        expect(await countsFrom("2001:db8:1:2::1")).toEqual([1]);
        expect(await countsFrom("2001:db8:1:2:ffff::9")).toEqual([2]);
        expect(await countsFrom("2001:db8:1:3::1")).toEqual([2, 1]);
    });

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

    // ----- Duplicate email / phone: refused before any code exists -----

    const expectRefusedWithoutCode = async (expectedFieldErrors: Record<string, string>) => {
        let hashed = false;
        replace(BcryptHelper, "bcryptHash", async (value: string) => {
            hashed = true;
            return `hash:${value}`;
        });

        const error = await errorOf(tRPCAuthServices.register(authContext(), zodValidationRegister.parse(INPUT)));

        expect(error).toBeInstanceOf(AuthError);
        expect(error?.code).toBe("CONFLICT");
        expect(error?.fieldErrors).toEqual(expectedFieldErrors);
        // Nothing generated, stored or sent
        expect(hashed).toBe(false);
        expect(pendingKeys()).toHaveLength(0);
        expect(sentMail).toHaveLength(0);
        expect(cookies[REGISTER_TOKEN_NAME]).toBeUndefined();
        expect(createdUsers).toHaveLength(0);
    };

    it("refuses an email that is already registered, before any code is generated or sent", async () => {
        taken = { email: true, phone: false };
        await expectRefusedWithoutCode({ email: EMAIL_REGISTERED });
    });

    it("refuses a phone number that is already registered, before any code is generated or sent", async () => {
        taken = { email: false, phone: true };
        await expectRefusedWithoutCode({ phone: PHONE_REGISTERED });
    });

    it("names both fields when the email and the phone are both registered", async () => {
        taken = { email: true, phone: true };
        await expectRefusedWithoutCode({ email: EMAIL_REGISTERED, phone: PHONE_REGISTERED });
    });

    it("gives the field messages in Lao for a Lao request", async () => {
        taken = { email: true, phone: true };
        const error = await errorOf(
            tRPCAuthServices.register({ ...authContext(), locale: "lo" }, zodValidationRegister.parse(INPUT))
        );
        expect(error?.fieldErrors).toEqual({
            email: "ອີເມວນີ້ຖືກລົງທະບຽນແລ້ວ.",
            phone: "ເບີໂທນີ້ຖືກລົງທະບຽນແລ້ວ.",
        });
    });

    it("checks the normalized email and phone (case, spaces, local phone format)", async () => {
        const input = zodValidationRegister.parse({ ...INPUT, email: "  NEW.User@EXAMPLE.test  ", phone: "020 5555 1234" });
        await tRPCAuthServices.register(authContext(), input);

        // Same values as stored on create (see the happy-path test)
        expect(takenLookups).toEqual([{ email: "new.user@example.test", phone: "+8562055551234" }]);
    });

    it("limits how often one phone number can be tried", async () => {
        for (let i = 0; i < 5; i++) {
            const input = zodValidationRegister.parse({ ...INPUT, email: `user${i}@example.test` });
            await tRPCAuthServices.register(authContext(), input);
        }
        const sixth = zodValidationRegister.parse({ ...INPUT, email: "user5@example.test" });
        expect((await errorOf(tRPCAuthServices.register(authContext(), sixth)))?.code).toBe("TOO_MANY_REQUESTS");
        // The limit hits before the duplicate check
        expect(takenLookups).toHaveLength(5);
    });

    // ----- Still checked after the code (the email / phone may be used meanwhile) -----

    it("tells a proven email owner that the phone was taken meanwhile, on the phone field", async () => {
        applyCookies(await tRPCAuthServices.register(authContext(), zodValidationRegister.parse(INPUT)));
        taken = { email: false, phone: true };

        const error = await errorOf(tRPCAuthServices.verifyRegister(authContext(), DEVICE));
        expect(error?.code).toBe("CONFLICT");
        expect(error?.message).toContain("phone");
        expect(error?.fieldErrors).toEqual({ phone: PHONE_REGISTERED });
        expect(createdUsers).toHaveLength(0);
    });

    it("lets only one of two concurrent registrations with the same phone create an account", async () => {
        const jarA: Record<string, string> = {};
        const jarB: Record<string, string> = {};
        const contextA = () => authContext(jarA);
        const contextB = () => ({ ...authContext(jarB), deviceFingerprint: "e".repeat(64) });

        // Like the @unique columns on User: a second insert of the same email / phone fails (P2002).
        replace(repo, "createSelfRegisteredUser", async (data: Record<string, unknown>) => {
            await Promise.resolve();
            const clash = ["email", "phone"].find((field) => createdUsers.some((user) => user[field] === data[field]));
            if (clash) throw Object.assign(new Error("Unique constraint failed"), { code: "P2002", meta: { target: [clash] } });
            createdUsers.push(data);
            return { id: `user-${createdUsers.length}`, email: data.email, role: "USER" };
        });

        // Both pass the check: neither account exists yet
        applyCookies(await tRPCAuthServices.register(contextA(), zodValidationRegister.parse(INPUT)), jarA);
        applyCookies(
            await tRPCAuthServices.register(contextB(), zodValidationRegister.parse({ ...INPUT, email: "other@example.test" })),
            jarB
        );

        // Both verify at the same time; the unique constraint stops the second insert
        const results = await Promise.allSettled([
            tRPCAuthServices.verifyRegister(contextA(), DEVICE),
            tRPCAuthServices.verifyRegister(contextB(), DEVICE),
        ]);

        expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
        const rejected = results.find((result) => result.status === "rejected") as PromiseRejectedResult;
        expect(rejected.reason.code).toBe("CONFLICT");
        expect(rejected.reason.fieldErrors).toEqual({ phone: PHONE_REGISTERED });
        expect(createdUsers).toHaveLength(1);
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

    it("is closed by default outside development", () => {
        delete process.env.PUBLIC_REGISTRATION;
        expect(tRPCAuthServices.registrationStatus()).toEqual({ open: false });
    });
});

describe("signing in again in the browser that registered", () => {
    type Device = { id: string; userId: string; publicKey: string; isTrusted: boolean; revokedAt: Date | null };
    type Browser = { keys: CryptoKeyPair; publicKey: string; deviceId: string };

    const EMAIL_A = "a@example.test";
    const EMAIL_B = "b@example.test";
    let devices: Device[];
    let challenges: number;

    /** Like lib/device/device-crypto.ts in the web app: one key per browser, one remembered device id. */
    const openBrowser = async (): Promise<Browser> => {
        const keys = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"])) as CryptoKeyPair;
        const publicKey = Buffer.from(await crypto.subtle.exportKey("spki", keys.publicKey)).toString("base64");
        return { keys, publicKey, deviceId: "" };
    };

    const registerIn = async (browser: Browser, email: string, phone: string) => {
        applyCookies(await tRPCAuthServices.register(authContext(), zodValidationRegister.parse({ ...INPUT, email, phone })));
        const verified = await tRPCAuthServices.verifyRegister(authContext(), { ...DEVICE, publicKey: browser.publicKey });
        applyCookies(verified);
        browser.deviceId = (verified.response.data as { deviceId: string }).deviceId;
    };

    const logout = async () => applyCookies(await tRPCAuthServices.signOut(authContext()));

    const login = async (browser: Browser, email: string, signedEmail = email) => {
        const clientTimestamp = Date.now();
        const clientNonce = crypto.randomUUID();
        const payload = DeviceCryptoHelper.buildLoginProofPayload({
            origin: "https://app.mylifeos.test", email: signedEmail, deviceId: browser.deviceId, timestamp: clientTimestamp, nonce: clientNonce,
        });
        const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, browser.keys.privateKey, new TextEncoder().encode(payload));
        const result = await tRPCAuthServices.signIn(authContext(), {
            email, password: INPUT.password, deviceName: "Browser", deviceId: browser.deviceId, clientTimestamp, clientNonce,
            deviceSignature: Buffer.from(signature).toString("base64"),
        });
        applyCookies(result);
        const data = result.response.data as { deviceId?: string; requiresOtp?: boolean };
        if (data.deviceId) browser.deviceId = data.deviceId;
        return data;
    };

    beforeEach(() => {
        devices = [];
        challenges = 0;
        const matches = (device: Device, where: Record<string, unknown>) =>
            Object.entries(where).every(([key, value]) =>
                value !== null && typeof value === "object" ? true : device[key as keyof Device] === value
            );
        replace(prisma.userDevice, "findUnique", async ({ where }: { where: { id: string } }) => devices.find((d) => d.id === where.id) ?? null);
        replace(prisma.userDevice, "findFirst", async ({ where }: { where: Record<string, unknown> }) => devices.find((d) => matches(d, where)) ?? null);
        replace(repo, "createSelfRegisteredUser", async (data: Record<string, unknown>) => {
            createdUsers.push(data);
            return { id: `user:${data.email}`, email: data.email, role: "USER" };
        });
        replace(repo, "registerTrustedDevice", async (p: { userId: string; publicKey: string }) => {
            const device = { id: crypto.randomUUID(), userId: p.userId, publicKey: p.publicKey, isTrusted: true, revokedAt: null };
            devices.push(device);
            return device;
        });
        replace(repo, "findActiveUserWithCredentialsByEmail", async (email: string) => {
            const user = createdUsers.find((u) => u.email === email);
            return user ? { id: `user:${email}`, email, userCredentials: { password: user.passwordHash } } : null;
        });
        replace(repo, "deleteKey", async () => undefined);
        replace(repo, "touchTrustedDevice", async () => undefined);
        replace(repo, "createOtpChallenge", async () => void challenges++);
        replace(repo, "setOtpChallenge", async () => undefined);
        replace(tRPCAuthServices, "ownsActiveSession", async () => true);
        replace(SessionHelper, "revokeSessionByToken", async () => undefined);
        replace(DeviceCryptoHelper, "checkAndRecordLoginNonce", async () => true);
    });

    it("does not ask for a code after logout", async () => {
        const browser = await openBrowser();
        await registerIn(browser, EMAIL_A, "02055550001");
        await logout();
        expect(cookies[AUTH_TOKEN_NAME]).toBeUndefined();

        expect(await login(browser, EMAIL_A)).toEqual({ deviceId: devices[0]!.id });
        expect(cookies[AUTH_TOKEN_NAME]).toBe("new-session-token");
        expect(challenges).toBe(0);
    });

    it("remembers every account that verified in the browser, not only the last one", async () => {
        const browser = await openBrowser();
        await registerIn(browser, EMAIL_A, "02055550001");
        await logout();
        await registerIn(browser, EMAIL_B, "02055550002");
        await logout();

        // The browser now sends B's device id
        expect(await login(browser, EMAIL_A)).toEqual({ deviceId: devices[0]!.id });
        await logout();
        expect(await login(browser, EMAIL_B)).toEqual({ deviceId: devices[1]!.id });
        expect(challenges).toBe(0);
    });

    it("asks for a code when the account never verified in this browser", async () => {
        const [first, second] = [await openBrowser(), await openBrowser()];
        await registerIn(first, EMAIL_A, "02055550001");
        await registerIn(second, EMAIL_B, "02055550002");

        expect(await login(second, EMAIL_A)).toMatchObject({ requiresOtp: true });
    });

    it("asks for a code when the account's device was revoked", async () => {
        const browser = await openBrowser();
        await registerIn(browser, EMAIL_A, "02055550001");
        await registerIn(browser, EMAIL_B, "02055550002");
        Object.assign(devices[0]!, { isTrusted: false, revokedAt: new Date() });

        expect(await login(browser, EMAIL_A)).toMatchObject({ requiresOtp: true });
    });

    it("asks for a code when the signature is by another key or for another account", async () => {
        const browser = await openBrowser();
        await registerIn(browser, EMAIL_A, "02055550001");
        await registerIn(browser, EMAIL_B, "02055550002");

        // Knows B's device id but not the key
        const thief = { ...(await openBrowser()), deviceId: browser.deviceId };
        expect(await login(thief, EMAIL_A)).toMatchObject({ requiresOtp: true });
        // A proof signed for B does not sign A in
        expect(await login(browser, EMAIL_A, EMAIL_B)).toMatchObject({ requiresOtp: true });
    });
});

describe("duplicate field errors over tRPC and REST", () => {
    const FIELD_ERRORS = { email: EMAIL_REGISTERED, phone: PHONE_REGISTERED };

    beforeEach(() => {
        replace(tRPCAuthServices, "register", async () => {
            throw new AuthError("Please change the email address or phone number that is already registered.", "CONFLICT", undefined, FIELD_ERRORS);
        });
    });

    it("tRPC puts them in error.data.fieldErrors, next to the usual code", async () => {
        const testRouter = t.router({
            register: t.procedure.mutation(({ ctx }) => tRPCAuthController.register(ctx, zodValidationRegister.parse(INPUT))),
        });
        const response = await fetchRequestHandler({
            endpoint: "/trpc",
            req: new Request("https://api.mylifeos.test/trpc/register", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: "{}",
            }),
            router: testRouter,
            createContext: () =>
                ({
                    getCookie: () => undefined,
                    authHeaders: { deviceId: "", requestId: "", timestamp: 0, signature: "" },
                    canonicalRequest: { origin: "", method: "POST", pathWithQuery: "/trpc/register", bodySha256: "" },
                    deviceFingerprint: FINGERPRINT,
                    locale: "en",
                }) as never,
        });
        const body = (await response.json()) as { error: { json: { data: Record<string, unknown> } } };

        expect(response.status).toBe(409);
        expect(body.error.json.data.code).toBe("CONFLICT");
        expect(body.error.json.data.fieldErrors).toEqual(FIELD_ERRORS);
    });

    it("REST puts the same object in fieldErrors", async () => {
        const app = new Hono();
        app.post("/register", (c) => restAuthController.register(c as never, zodValidationRegister.parse(INPUT)));
        const response = await app.request("/register", { method: "POST" });
        const body = (await response.json()) as Record<string, unknown>;

        expect(response.status).toBe(409);
        expect(body).toMatchObject({ success: false, fieldErrors: FIELD_ERRORS });
    });

    it("other errors keep their usual shape (no fieldErrors)", async () => {
        replace(tRPCAuthServices, "register", async () => {
            throw new AuthError("closed", "FORBIDDEN");
        });
        const app = new Hono();
        app.post("/register", (c) => restAuthController.register(c as never, zodValidationRegister.parse(INPUT)));
        const body = (await (await app.request("/register", { method: "POST" })).json()) as Record<string, unknown>;

        expect(body).toEqual({ success: false, message: "closed" });
    });
});
