import { afterEach, describe, expect, it } from "bun:test";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";
process.env.API_ORIGIN = "https://api.mylifeos.test";
// The allowed-origin list is cached for the whole test run: use the shared test origin.
process.env.CORS_ORIGIN = "https://app.mylifeos.test";

// Loads .env before anything reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [session, { UserAuthMiddlewareHelper }, { DeviceCryptoHelper }, { prisma }, { guestProcedure, protectedProcedure, router, t }, { AUTH_TOKEN_NAME }] =
    await Promise.all([
        import("./util.session"),
        import("./util.authMiiddleware"),
        import("./util.deviceCrypto"),
        import("@/server/config/config.db"),
        import("@/server/server/trpc/trpc.procedures"),
        import("./util.variable"),
    ]);

const {
    SessionHelper,
    getSlidingExpiry,
    getSessionRenewIntervalSeconds,
    SESSION_IDLE_SECONDS,
    SESSION_SHORT_IDLE_SECONDS,
    SESSION_MAX_LIFETIME_SECONDS,
    SESSION_TTL_SECONDS,
} = session;

const DAY = 24 * 60 * 60 * 1000;
// Real time: findActiveSessionByToken compares with the clock.
const NOW = new Date();
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY);
const daysFromNow = (days: number) => new Date(NOW.getTime() + days * DAY);

// ---- small patch helper: every replaced method is restored after each test ----
const restores: Array<() => void> = [];
const replace = <T extends object, K extends keyof T>(target: T, key: K, value: T[K]) => {
    const original = target[key];
    target[key] = value;
    restores.push(() => {
        target[key] = original;
    });
};
afterEach(() => {
    while (restores.length) restores.pop()!();
});

describe("sliding session settings", () => {
    it("is 30 days idle and 90 days at most, renewed about once a day", () => {
        expect(SESSION_IDLE_SECONDS).toBe(30 * 24 * 60 * 60);
        expect(SESSION_MAX_LIFETIME_SECONDS).toBe(90 * 24 * 60 * 60);
        expect(getSessionRenewIntervalSeconds(true)).toBe(24 * 60 * 60);
        // A new session (and its cookie) starts with the idle lifetime, as before.
        expect(SESSION_TTL_SECONDS).toBe(SESSION_IDLE_SECONDS);
    });

    it("is 12 hours idle without Remember me, renewed every 24 minutes", () => {
        expect(SESSION_SHORT_IDLE_SECONDS).toBe(12 * 60 * 60);
        expect(getSessionRenewIntervalSeconds(false)).toBe(24 * 60);
    });
});

describe("getSlidingExpiry", () => {
    it("does nothing for a session used again within a day", () => {
        const s = { createdAt: daysAgo(0.5), expiresAt: new Date(daysAgo(0.5).getTime() + 30 * DAY), isPersistent: true };
        expect(getSlidingExpiry(s, NOW)).toBeNull();
    });

    it("moves the expiry to 30 days after this use", () => {
        const s = { createdAt: daysAgo(10), expiresAt: daysFromNow(20), isPersistent: true };
        expect(getSlidingExpiry(s, NOW)).toEqual(daysFromNow(30));
    });

    it("never goes past 90 days after sign-in", () => {
        const s = { createdAt: daysAgo(80), expiresAt: daysFromNow(5), isPersistent: true };
        // 30 days from now would be day 110: capped at day 90 = 10 days from now.
        expect(getSlidingExpiry(s, NOW)).toEqual(daysFromNow(10));
    });

    it("stops renewing near the 90-day limit", () => {
        const s = { createdAt: daysAgo(89.5), expiresAt: daysFromNow(0.2), isPersistent: true };
        expect(getSlidingExpiry(s, NOW)).toBeNull();
    });

    it("keeps an active user signed in for 90 days, then requires a new sign-in", () => {
        const createdAt = daysAgo(0);
        let expiresAt = daysFromNow(30);
        // Use the app every day for 100 days.
        for (let day = 1; day <= 100; day++) {
            const now = daysFromNow(day);
            if (expiresAt <= now) {
                expect(day).toBe(90);
                return;
            }
            expiresAt = getSlidingExpiry({ createdAt, expiresAt, isPersistent: true }, now) ?? expiresAt;
        }
        throw new Error("session never expired");
    });

    it("slides a session without Remember me by 12 hours", () => {
        const s = { createdAt: daysAgo(0.5), expiresAt: new Date(NOW.getTime() + 2 * 60 * 60 * 1000), isPersistent: false };
        expect(getSlidingExpiry(s, NOW)).toEqual(new Date(NOW.getTime() + 12 * 60 * 60 * 1000));
    });

    it("does not write again within 24 minutes for a session without Remember me", () => {
        const s = { createdAt: NOW, expiresAt: new Date(NOW.getTime() + SESSION_SHORT_IDLE_SECONDS * 1000), isPersistent: false };
        const minutes = (m: number) => new Date(NOW.getTime() + m * 60 * 1000);
        expect(getSlidingExpiry(s, minutes(10))).toBeNull();
        expect(getSlidingExpiry(s, minutes(25))).toEqual(new Date(minutes(25).getTime() + 12 * 60 * 60 * 1000));
    });
});

describe("findActiveSessionByToken", () => {
    const stored = (overrides: Record<string, unknown>) =>
        replace(prisma.userSession, "findUnique", (async () => ({
            id: "s1",
            revokedAt: null,
            createdAt: daysAgo(1),
            expiresAt: daysFromNow(29),
            user: {},
            device: {},
            ...overrides,
        })) as never);

    it("returns a valid session", async () => {
        stored({});
        expect(await SessionHelper.findActiveSessionByToken("raw")).not.toBeNull();
    });

    it("rejects a session older than 90 days even if its expiry says otherwise", async () => {
        stored({ createdAt: daysAgo(91), expiresAt: daysFromNow(5) });
        expect(await SessionHelper.findActiveSessionByToken("raw")).toBeNull();
    });

    it("rejects an idle session past its expiry", async () => {
        stored({ expiresAt: daysAgo(0.01) });
        expect(await SessionHelper.findActiveSessionByToken("raw")).toBeNull();
    });
});

// ---- requireAuth with every check passing, so only the session dates matter ----
const DEVICE = {
    id: "device-1",
    isTrusted: true,
    revokedAt: null,
    publicKey: "pk",
    deviceFingerprint: "f".repeat(64),
};

const stubValidRequest = (sessionDates: { createdAt: Date; expiresAt: Date; isPersistent?: boolean }) => {
    const touches: Array<Date | undefined> = [];
    replace(SessionHelper, "findActiveSessionByToken", (async () => ({
        id: "session-1",
        deviceId: DEVICE.id,
        isPersistent: true,
        ...sessionDates,
        revokedAt: null,
        device: DEVICE,
        user: { id: "user-1", role: "USER", isActive: true, deletedAt: null },
    })) as never);
    replace(SessionHelper, "touchSessionAndDevice", (async (_s: string, _d: string, _ua?: string, expiresAt?: Date) => {
        touches.push(expiresAt);
    }) as never);
    replace(DeviceCryptoHelper, "isValidTimestamp", (() => true) as never);
    replace(DeviceCryptoHelper, "buildCanonicalPayload", (() => "payload") as never);
    replace(DeviceCryptoHelper, "verifyEcdsaP256Signature", (async () => true) as never);
    replace(DeviceCryptoHelper, "checkAndRecordReplay", (async () => true) as never);
    replace(DeviceCryptoHelper, "isDeviceFingerprintMatch", (() => true) as never);
    return touches;
};

const params = {
    token: "raw-token",
    deviceFingerprint: DEVICE.deviceFingerprint,
    deviceId: DEVICE.id,
    requestId: "req-1",
    timestamp: String(Date.now()),
    signature: "sig",
    origin: "https://api.mylifeos.test",
    method: "GET",
    pathWithQuery: "/trpc/a",
    bodySha256: "x",
    userAgent: "ua",
    locale: "en" as const,
};

describe("requireAuth sliding session", () => {
    it("extends a session due for renewal and returns the new cookie max-age", async () => {
        const touches = stubValidRequest({ createdAt: new Date(Date.now() - 10 * DAY), expiresAt: new Date(Date.now() + 20 * DAY) });

        const result = await UserAuthMiddlewareHelper.requireAuth(params);
        await Promise.resolve();

        const thirtyDays = 30 * 24 * 60 * 60;
        expect(result.renewedCookieMaxAge).toBeGreaterThan(thirtyDays - 5);
        expect(result.renewedCookieMaxAge).toBeLessThanOrEqual(thirtyDays);
        expect(touches).toHaveLength(1);
        expect(touches[0]!.getTime()).toBeGreaterThan(Date.now() + 29.9 * DAY);
    });

    it("only updates lastUsedAt when the session was renewed recently", async () => {
        const touches = stubValidRequest({ createdAt: new Date(Date.now() - DAY / 2), expiresAt: new Date(Date.now() + 29.8 * DAY) });

        const result = await UserAuthMiddlewareHelper.requireAuth(params);
        await Promise.resolve();

        expect(result.renewedCookieMaxAge).toBeUndefined();
        expect(touches).toEqual([undefined]);
    });

    it("slides a session without Remember me but never re-sends its browser-session cookie", async () => {
        const touches = stubValidRequest({
            createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
            expiresAt: new Date(Date.now() + 10 * 60 * 60 * 1000),
            isPersistent: false,
        });

        const result = await UserAuthMiddlewareHelper.requireAuth(params);
        await Promise.resolve();

        expect(result.renewedCookieMaxAge).toBeUndefined();
        expect(touches).toHaveLength(1);
        expect(touches[0]!.getTime()).toBeGreaterThan(Date.now() + 11.9 * 60 * 60 * 1000);
    });
});

// ---- the transports send the cookie again, once per request ----
describe("tRPC sends the renewed cookie", () => {
    const testRouter = router({
        a: protectedProcedure.query(({ ctx }) => ctx.userInfo.userId),
        b: protectedProcedure.query(({ ctx }) => ctx.userInfo.userId),
        guest: guestProcedure.query(() => "guest"),
    });

    const makeCtx = () => {
        const setCookies: Array<{ name: string; value: string; maxAge?: number }> = [];
        const ctx = {
            req: new Request("https://api.test/trpc/a,b?batch=1"),
            getCookie: (name: string) => (name === AUTH_TOKEN_NAME ? "raw-token" : undefined),
            setCookie: (name: string, value: string, options?: { maxAge?: number }) =>
                setCookies.push({ name, value, maxAge: options?.maxAge }),
            deleteCookie: () => undefined,
            authHeaders: { deviceId: "d", requestId: "r", timestamp: "1", signature: "s", algorithm: "" },
            canonicalRequest: { origin: "o", method: "GET", pathWithQuery: "/trpc/a,b?batch=1", bodySha256: "" },
            deviceFingerprint: "f",
            userAgent: "ua",
            locale: "en",
        };
        return { ctx: ctx as never, setCookies };
    };

    const stubAuth = (renewedCookieMaxAge?: number) =>
        replace(UserAuthMiddlewareHelper, "requireAuth", (async () => ({
            userId: "user-1",
            role: "USER",
            deviceId: "d",
            sessionId: "s",
            deviceFingerprint: "f",
            ...(renewedCookieMaxAge && { renewedCookieMaxAge }),
        })) as never);

    it("sets the same token with the new max-age once for a whole batch", async () => {
        stubAuth(2_592_000);
        const { ctx, setCookies } = makeCtx();
        const caller = t.createCallerFactory(testRouter)(ctx);

        await Promise.all([caller.a(), caller.b()]);

        expect(setCookies).toEqual([{ name: AUTH_TOKEN_NAME, value: "raw-token", maxAge: 2_592_000 }]);
    });

    it("sends no cookie when nothing was renewed", async () => {
        stubAuth();
        const { ctx, setCookies } = makeCtx();
        await t.createCallerFactory(testRouter)(ctx).a();
        expect(setCookies).toEqual([]);
    });
});

describe("browser-session cookie (Remember me not ticked)", () => {
    const op = { action: "set" as const, name: AUTH_TOKEN_NAME, value: "raw-token" };

    it("has no Max-Age on REST, so the browser deletes it when it closes", async () => {
        const { Hono } = await import("hono");
        const { executeCookieOperationsOnHono } = await import("@/server/modules/auth/core/cookie/auth.cookie");
        const app = new Hono();
        app.get("/", (c) => {
            executeCookieOperationsOnHono(c, [op]);
            return c.text("ok");
        });

        const header = (await app.request("/")).headers.get("set-cookie") ?? "";
        expect(header).toContain("raw-token");
        expect(header).toContain("HttpOnly");
        expect(header).not.toContain("Max-Age");
        expect(header).not.toContain("Expires");
    });

    it("overrides the 30-day default on tRPC too", async () => {
        const { executeCookieOperationsOnTRPC } = await import("@/server/modules/auth/core/cookie/auth.cookie");
        const { CookieHelper } = await import("./util.cookie");
        const sent: Array<Record<string, unknown>> = [];
        // Same merge as MyContext.setCookie: defaults first, then the options given.
        executeCookieOperationsOnTRPC(
            {
                setCookie: (_n, _v, options) => sent.push({ ...CookieHelper.option, ...options }),
                deleteCookie: () => undefined,
            },
            [op]
        );
        expect(sent).toHaveLength(1);
        expect(sent[0]!.maxAge).toBeUndefined();
    });
});
