import { afterEach, describe, expect, it } from "bun:test";
import { Hono } from "hono";
import { createPatcher } from "@/server/utils/util.testHelpers";

await import("@/server/config/config.env");

const [{ getIPAddress }, { assertWebProxySecret }, { RateLimiterMiddleware }, { WEB_CLIENT_IP_HEADER, WEB_PROXY_SECRET_HEADER }] =
    await Promise.all([
        import("./trpc.context"),
        import("@/server/config/config.secureEnv"),
        import("@/server/middleware/middleware.http.rateLimit"),
        import("@workspace/shared/utils/util.clientIp"),
    ]);

const SECRET = "web-proxy-secret-used-only-by-this-test-0000";
const WEB_SERVER_IP = "10.0.0.9";
const original = { trust: process.env.TRUST_PROXY, secret: process.env.WEB_PROXY_SECRET };
const { patch, restore } = createPatcher();

afterEach(() => {
    restore();
    process.env.TRUST_PROXY = original.trust;
    if (original.secret === undefined) delete process.env.WEB_PROXY_SECRET;
    else process.env.WEB_PROXY_SECRET = original.secret;
});

/** The IP the API sees for a request whose TCP peer is the web server. */
const ipFor = async (headers: Record<string, string>, { secret = SECRET, trust = "1" }: { secret?: string; trust?: string } = {}) => {
    process.env.WEB_PROXY_SECRET = secret;
    process.env.TRUST_PROXY = trust;
    let ip = "";
    const app = new Hono();
    app.all("*", (c) => {
        ip = getIPAddress(c);
        return c.text("ok");
    });
    await app.request("/api/v1/trpc/x", { headers }, { incoming: { socket: { remoteAddress: WEB_SERVER_IP } } });
    return ip;
};

const fromWeb = (ip: string, secret = SECRET) => ({
    [WEB_CLIENT_IP_HEADER]: ip,
    [WEB_PROXY_SECRET_HEADER]: secret,
    // What the proxy in front of the API appended: the web server.
    "x-forwarded-for": `${ip}, ${WEB_SERVER_IP}`,
});

describe("client IP of a request that came through the web server", () => {
    it("is the visitor, not the web server", async () => {
        expect(await ipFor(fromWeb("203.0.113.7"))).toBe("203.0.113.7");
        expect(await ipFor(fromWeb("2001:db8::7"))).toBe("2001:db8::7");
        // It does not depend on how many proxies sit in front of the API.
        for (const trust of ["false", "2", "cloudflare"]) expect(await ipFor(fromWeb("203.0.113.7"), { trust })).toBe("203.0.113.7");
    });

    it("is ignored with a wrong or missing secret", async () => {
        expect(await ipFor(fromWeb("6.6.6.6", "a-guess"))).toBe(WEB_SERVER_IP);
        expect(await ipFor(fromWeb("6.6.6.6", ""))).toBe(WEB_SERVER_IP);
        expect(await ipFor({ [WEB_CLIENT_IP_HEADER]: "6.6.6.6", "x-forwarded-for": "198.51.100.66" })).toBe("198.51.100.66");
    });

    it("is ignored when the API has no secret, also for an empty one", async () => {
        expect(await ipFor(fromWeb("6.6.6.6", ""), { secret: "" })).toBe(WEB_SERVER_IP);
        expect(await ipFor(fromWeb("6.6.6.6"), { secret: "" })).toBe(WEB_SERVER_IP);
    });

    it("is ignored when it is not an IP address", async () => {
        for (const value of ["", "not-an-ip", "203.0.113.7, 6.6.6.6", "203.0.113.999", "203.0.113.7:443"]) {
            expect(await ipFor({ ...fromWeb("203.0.113.7"), [WEB_CLIENT_IP_HEADER]: value })).toBe(WEB_SERVER_IP);
        }
    });
});

describe("rate limit of two visitors of the web app", () => {
    it("counts each of them on their own", async () => {
        const counts = new Map<string, number>();
        patch(RateLimiterMiddleware, "store", {
            pipeline: () => {
                let count = 0;
                return {
                    pttl: () => 0,
                    expire: () => 0,
                    incrby: (key: string, by: number) => {
                        count = (counts.get(key) ?? 0) + by;
                        counts.set(key, count);
                    },
                    exec: async () => [0, count, 0],
                };
            },
            set: async () => "OK",
        });
        process.env.WEB_PROXY_SECRET = SECRET;
        process.env.TRUST_PROXY = "1";

        const app = new Hono();
        app.all("*", async (c) => c.json(await RateLimiterMiddleware.limitAuth(c, "en")));
        const signIn = async (ip: string) => (await (await app.request("/api/v1/trpc/app.auth.signIn", { headers: fromWeb(ip) })).json()).limited;

        for (let i = 0; i < 15; i++) expect(await signIn("198.51.100.66")).toBe(false);
        expect(await signIn("198.51.100.66")).toBe(true);
        expect(await signIn("203.0.113.7")).toBe(false);
    });
});

describe("WEB_PROXY_SECRET at startup", () => {
    it("may be left out", () => {
        expect(() => assertWebProxySecret(undefined, ["other"])).not.toThrow();
        expect(() => assertWebProxySecret("", ["other"])).not.toThrow();
    });

    it("stops the server when it is short or reuses another secret", () => {
        expect(() => assertWebProxySecret("a".repeat(31), [])).toThrow("WEB_PROXY_SECRET must be at least 32 characters long");
        expect(() => assertWebProxySecret(SECRET, ["other", SECRET])).toThrow("WEB_PROXY_SECRET must differ from USER_SECRET and SESSION_SECRET");
        expect(() => assertWebProxySecret(SECRET, ["other"])).not.toThrow();
    });
});
