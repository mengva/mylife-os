import { afterEach, describe, expect, it, spyOn } from "bun:test";
import { Hono, type Context as HonoContext } from "hono";
import { RateLimiterMemory } from "rate-limiter-flexible";
import { createPatcher } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before anything reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [{ RateLimiterMiddleware, clientIpFromForwardedFor }, { parseTrustProxy }] = await Promise.all([
    import("./middleware.http.rateLimit"),
    import("@/server/config/config.secureEnv"),
]);

const SOCKET_IP = "10.0.0.5";
const originalTrustProxy = process.env.TRUST_PROXY;

afterEach(() => {
    process.env.TRUST_PROXY = originalTrustProxy;
});

/** Runs `read` inside a real Hono request whose TCP peer is SOCKET_IP. */
const withContext = async <T>(
    read: (c: HonoContext) => T | Promise<T>,
    { path = "/api/v1/trpc/app.auth.signIn", headers = {} }: { path?: string; headers?: Record<string, string> } = {},
): Promise<T> => {
    let result: T | undefined;
    const app = new Hono();
    app.all("*", async (c) => {
        result = await read(c);
        return c.text("ok");
    });
    await app.request(path, { method: "POST", headers }, { incoming: { socket: { remoteAddress: SOCKET_IP } } });
    return result as T;
};

const ipFor = (trustProxy: string, headers: Record<string, string>) => {
    process.env.TRUST_PROXY = trustProxy;
    return withContext((c) => RateLimiterMiddleware.getIpAddress(c), { headers });
};

describe("parseTrustProxy", () => {
    it("accepts false, true, cloudflare and 1-10 proxies", () => {
        expect(parseTrustProxy("false")).toEqual({ mode: "none" });
        expect(parseTrustProxy("0")).toEqual({ mode: "none" });
        expect(parseTrustProxy("true")).toEqual({ mode: "hops", hops: 1 });
        expect(parseTrustProxy(" 2 ")).toEqual({ mode: "hops", hops: 2 });
        expect(parseTrustProxy("Cloudflare")).toEqual({ mode: "cloudflare" });
    });

    it("rejects anything else, so a typo stops the server at startup", () => {
        for (const value of ["", "yes", "11", "-1", "1.5", undefined]) {
            expect(parseTrustProxy(value)).toBeNull();
        }
    });
});

describe("clientIpFromForwardedFor", () => {
    it("counts proxies from the right", () => {
        expect(clientIpFromForwardedFor("1.1.1.1, 2.2.2.2, 3.3.3.3", 1)).toBe("3.3.3.3");
        expect(clientIpFromForwardedFor("1.1.1.1, 2.2.2.2, 3.3.3.3", 2)).toBe("2.2.2.2");
    });

    it("returns nothing when the request skipped a proxy", () => {
        expect(clientIpFromForwardedFor("3.3.3.3", 2)).toBeUndefined();
        expect(clientIpFromForwardedFor("", 1)).toBeUndefined();
        expect(clientIpFromForwardedFor(null, 1)).toBeUndefined();
    });
});

describe("getIpAddress", () => {
    it("ignores every forwarded header when no proxy is trusted", async () => {
        const ip = await ipFor("false", {
            "x-forwarded-for": "6.6.6.6",
            "cf-connecting-ip": "7.7.7.7",
            "x-real-ip": "8.8.8.8",
        });
        expect(ip).toBe(SOCKET_IP);
    });

    it("cannot be changed by a fake X-Forwarded-For prefix", async () => {
        // The proxy appended the real client 203.0.113.9; the client wrote the rest.
        const first = await ipFor("1", { "x-forwarded-for": "6.6.6.6, 203.0.113.9" });
        const second = await ipFor("1", { "x-forwarded-for": "7.7.7.7, 8.8.8.8, 203.0.113.9" });
        expect(first).toBe("203.0.113.9");
        expect(second).toBe("203.0.113.9");
    });

    it("treats true as one proxy", async () => {
        expect(await ipFor("true", { "x-forwarded-for": "6.6.6.6, 203.0.113.9" })).toBe("203.0.113.9");
    });

    it("reads further left for each extra proxy", async () => {
        const ip = await ipFor("2", { "x-forwarded-for": "6.6.6.6, 203.0.113.9, 172.16.0.1" });
        expect(ip).toBe("203.0.113.9");
    });

    it("falls back to the socket address when the header is missing or too short", async () => {
        expect(await ipFor("1", {})).toBe(SOCKET_IP);
        expect(await ipFor("2", { "x-forwarded-for": "203.0.113.9" })).toBe(SOCKET_IP);
    });

    it("uses CF-Connecting-IP only in cloudflare mode", async () => {
        const headers = { "cf-connecting-ip": "203.0.113.9", "x-forwarded-for": "6.6.6.6" };
        expect(await ipFor("cloudflare", headers)).toBe("203.0.113.9");
        expect(await ipFor("1", headers)).toBe("6.6.6.6");
        expect(await ipFor("cloudflare", { "x-forwarded-for": "6.6.6.6" })).toBe(SOCKET_IP);
    });
});

describe("countAuthCalls", () => {
    const count = (path: string) => withContext((c) => RateLimiterMiddleware.countAuthCalls(c), { path });

    it("puts the registration endpoints under the strict auth limit (tRPC and REST)", async () => {
        for (const name of ["register", "resendRegisterCode", "verifyRegister"]) {
            expect(await count(`/api/v1/trpc/app.auth.${name}`)).toBe(1);
            expect(await count(`/api/v1/auth/${name}`)).toBe(1);
        }
    });

    it("puts changing the password under the strict auth limit: it checks a password", async () => {
        expect(await count("/api/v1/trpc/app.auth.changePassword")).toBe(1);
    });

    it("counts each auth call in a tRPC batch", async () => {
        expect(await count("/api/v1/trpc/app.auth.register,app.auth.verifyRegister,app.auth.registrationStatus?batch=1")).toBe(2);
    });

    it("leaves the public registration status on the normal limit", async () => {
        expect(await count("/api/v1/trpc/app.auth.registrationStatus")).toBe(0);
        expect(await count("/api/v1/auth/registrationStatus")).toBe(0);
    });
});

describe("limitAuth when Redis is unavailable", () => {
    const { patch, restore } = createPatcher();
    afterEach(restore);

    const failingStore = (exec: () => Promise<unknown[]>) => ({
        pipeline: () => ({ pttl: () => undefined, incrby: () => undefined, expire: () => undefined, exec }),
        set: async () => "OK",
    });

    const useStore = (exec: () => Promise<unknown[]>) => {
        patch(RateLimiterMiddleware, "store", failingStore(exec));
        // A fresh limiter, so the attempts here never count in another test.
        patch(RateLimiterMiddleware, "authLimiter", new RateLimiterMemory({ points: 2, duration: 900, blockDuration: 300 }));
    };

    const attempt = () => withContext((c) => RateLimiterMiddleware.limitAuth(c, "en"));

    it("keeps limiting in memory and logs one short line per failure", async () => {
        useStore(async () => { throw new Error("connection refused"); });
        const warn = spyOn(console, "warn").mockImplementation(() => undefined);
        try {
            expect(await attempt()).toEqual({ limited: false });
            expect(await attempt()).toEqual({ limited: false });
            expect(await attempt()).toMatchObject({ limited: true, retryAfterSeconds: 300 });

            expect(warn).toHaveBeenCalledTimes(3);
            expect(warn.mock.calls[0]).toEqual([
                "[rateLimit] Redis unavailable, using the in-memory auth limiter: connection refused",
            ]);
        } finally {
            warn.mockRestore();
        }
    });

    it("stops waiting for a stalled Redis after 1.5 seconds", async () => {
        useStore(() => new Promise(() => undefined));
        const warn = spyOn(console, "warn").mockImplementation(() => undefined);
        try {
            const startedAt = performance.now();
            expect(await attempt()).toEqual({ limited: false });
            expect(performance.now() - startedAt).toBeLessThan(2_500);
            expect(String(warn.mock.calls[0]?.[0])).toEndWith("Redis timeout after 1500ms");
        } finally {
            warn.mockRestore();
        }
    });
});

describe("limitApi", () => {
    const { patch, restore } = createPatcher();
    afterEach(restore);

    const attempt = () => withContext((c) => RateLimiterMiddleware.limitApi(c, "en"), { path: "/api/v1/trpc/app.dashboard.summary" });

    it("uses the shared Redis counter and reports its retry time", async () => {
        patch(RateLimiterMiddleware, "store", {
            pipeline: () => ({
                incrby: () => undefined,
                expire: () => undefined,
                pttl: () => undefined,
                exec: async () => [101, 1, 42_000],
            }),
            set: async () => "OK",
        });

        expect(await attempt()).toMatchObject({ limited: true, retryAfterSeconds: 42 });
    });

    it("lets a page of photos through without using up the API limit", async () => {
        const counts = new Map<string, number>();
        patch(RateLimiterMiddleware, "store", {
            pipeline: () => {
                let count = 0;
                return {
                    incrby: (key: string) => { count = (counts.get(key) ?? 0) + 1; counts.set(key, count); },
                    expire: () => undefined,
                    pttl: () => undefined,
                    exec: async () => [count, 1, 42_000],
                };
            },
            set: async () => "OK",
        });
        const check = (path: string) => withContext((c) => RateLimiterMiddleware.check(c, "en"), { path });
        for (let i = 0; i < 300; i++) expect(await check("/media/contacts/a")).toEqual({ limited: false });
        expect(await check("/media/contacts/a")).toMatchObject({ limited: true });
        expect(await check("/api/v1/trpc/app.dashboard.summary")).toEqual({ limited: false });
    });

    it("keeps a temporary in-memory limit if Redis is unavailable", async () => {
        patch(RateLimiterMiddleware, "store", {
            pipeline: () => ({
                incrby: () => undefined,
                expire: () => undefined,
                pttl: () => undefined,
                exec: async () => { throw new Error("connection refused"); },
            }),
            set: async () => "OK",
        });
        patch(RateLimiterMiddleware, "apiLimiter", new RateLimiterMemory({ points: 1, duration: 60 }));
        const warn = spyOn(console, "warn").mockImplementation(() => undefined);
        try {
            expect(await attempt()).toEqual({ limited: false });
            expect(await attempt()).toMatchObject({ limited: true });
            expect(String(warn.mock.calls[0]?.[0])).toContain("in-memory API limiter");
        } finally {
            warn.mockRestore();
        }
    });
});
