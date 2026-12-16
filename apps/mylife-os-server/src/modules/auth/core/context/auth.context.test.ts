import { describe, expect, it } from "bun:test";
import { Hono, type Context as HonoContext } from "hono";
import type { AppEnv } from "@/server/server/trpc/trpc.context";
import {
    buildAuthContextFromRequest,
    buildAuthContextFromTRPC,
} from "./auth.context";

const API_ORIGIN = "https://api.mylifeos.test";
const APP_ORIGIN = "https://app.mylifeos.test";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.API_ORIGIN = API_ORIGIN;
process.env.CORS_ORIGIN = APP_ORIGIN;

const createTRPCContext = (corsOrigin: string) => ({
    getCookie: () => undefined,
    ip: "127.0.0.1",
    deviceFingerprint: "device-fingerprint",
    userInfo: {},
    authHeaders: {
        deviceId: "",
        requestId: "",
        timestamp: "",
        signature: "",
        algorithm: "",
    },
    corsOrigin,
    canonicalRequest: {
        origin: API_ORIGIN,
        method: "POST",
        pathWithQuery: "/trpc/app.auth.signIn",
        bodySha256: "body-hash",
    },
    userAgent: "test-agent",
    locale: "en",
});

describe("AuthContext login origin", () => {
    it("uses the validated browser origin rather than the API signing origin", () => {
        const authContext = buildAuthContextFromTRPC(
            createTRPCContext(APP_ORIGIN)
        );

        expect(authContext.browserOrigin).toBe(APP_ORIGIN);
        expect(authContext.apiOrigin).toBe(API_ORIGIN);
        expect(authContext.browserOrigin).not.toBe(authContext.apiOrigin);
    });

    it("leaves the login origin empty when the request origin was not trusted", () => {
        const authContext = buildAuthContextFromTRPC(
            createTRPCContext("")
        );

        expect(authContext.browserOrigin).toBe("");
        expect(authContext.apiOrigin).toBe(API_ORIGIN);
    });

    it("keeps browser and API origins separate for REST requests", async () => {
        const app = new Hono<AppEnv>();
        app.get("/context", async (c) => {
            const authContext = await buildAuthContextFromRequest(c);
            return c.json({
                browserOrigin: authContext.browserOrigin,
                apiOrigin: authContext.apiOrigin,
            });
        });

        const response = await app.request("/context", {
            headers: { origin: APP_ORIGIN },
        });
        const data = await response.json();

        expect(data).toEqual({
            browserOrigin: APP_ORIGIN,
            apiOrigin: API_ORIGIN,
        });
    });

    it("does not trust a REST browser origin outside the allowlist", async () => {
        const app = new Hono<AppEnv>();
        app.get("/context", async (c) => {
            const authContext = await buildAuthContextFromRequest(c);
            return c.json({
                browserOrigin: authContext.browserOrigin,
                apiOrigin: authContext.apiOrigin,
            });
        });

        const response = await app.request("/context", {
            headers: { origin: "https://attacker.invalid" },
        });
        const data = await response.json();

        expect(data).toEqual({
            browserOrigin: "",
            apiOrigin: API_ORIGIN,
        });
    });
});
