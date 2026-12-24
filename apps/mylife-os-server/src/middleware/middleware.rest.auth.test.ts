import { afterEach, describe, expect, it } from "bun:test";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";
process.env.API_ORIGIN = "https://api.mylifeos.test";
// The allowed-origin list is cached on first use for the whole test run, so use the same
// test origin as the other suites instead of the real .env value.
process.env.CORS_ORIGIN = "https://app.mylifeos.test";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [{ Hono }, { createRouter }, { UserAuthMiddlewareHelper }, { AuthError }, { getAuthMiddlewareMessage }] =
    await Promise.all([
        import("hono"),
        import("@/server/server/rest/rest.procedures"),
        import("@/server/utils/util.authMiiddleware"),
        import("@/server/modules/auth/core/error/auth.error"),
        import("@/server/locales/auth/locale.auth.middleware"),
    ]);

import type { AppEnv } from "@/server/server/trpc/trpc.context";
import type { Locale } from "@workspace/shared/locale/common";
import type { Permission } from "@workspace/shared/schema/auth";

type Role = "USER" | "ADMIN" | "SUPER_ADMIN";

const originalRequireAuth = UserAuthMiddlewareHelper.requireAuth;
const originalConsoleError = console.error;

afterEach(() => {
    UserAuthMiddlewareHelper.requireAuth = originalRequireAuth;
    console.error = originalConsoleError;
});

const signedInAs = (role: Role) => {
    UserAuthMiddlewareHelper.requireAuth = (async () => ({
        userId: "user-1",
        role,
        deviceId: "device-1",
        sessionId: "session-1",
        deviceFingerprint: "fp",
    })) as typeof UserAuthMiddlewareHelper.requireAuth;
};

const requireAuthThrows = (error: unknown) => {
    UserAuthMiddlewareHelper.requireAuth = (async () => {
        throw error;
    }) as typeof UserAuthMiddlewareHelper.requireAuth;
};

/** Captures console.error calls instead of printing them. */
const captureErrors = () => {
    const calls: unknown[][] = [];
    console.error = (...args: unknown[]) => {
        calls.push(args);
    };
    return calls;
};

/** A Hono app with one protected route and one route per permission check. */
const buildApp = (locale: Locale, permission: Permission = "user:read") => {
    const app = new Hono<AppEnv>();
    app.use("*", async (c, next) => {
        c.set("locale", locale);
        await next();
    });

    const { router, protectedProcedure, permissionProcedure } = createRouter();
    protectedProcedure.get("/me", (c) => c.json({ success: true, userId: c.get("userInfo")?.userId }));
    permissionProcedure(permission).get("/admin", (c) => c.json({ success: true }));

    app.route("/api", router);
    return app;
};

const call = async (app: ReturnType<typeof buildApp>, path: string) => {
    const res = await app.request(path);
    return { status: res.status, body: (await res.json()) as { success: boolean; message?: string } };
};

describe("REST auth errors", () => {
    it("returns 401 with the localized message when the user is not signed in", async () => {
        const message = getAuthMiddlewareMessage("lo", "tokenMissing");
        requireAuthThrows(new AuthError(message, "UNAUTHORIZED"));
        const errors = captureErrors();

        const { status, body } = await call(buildApp("lo"), "/api/me");

        expect(status).toBe(401);
        expect(body).toEqual({ success: false, message });
        expect(errors).toHaveLength(0); // normal traffic, not logged
    });

    it("keeps the status of other expected failures (403)", async () => {
        requireAuthThrows(new AuthError("Device is no longer trusted.", "FORBIDDEN"));
        captureErrors();

        const { status } = await call(buildApp("en"), "/api/me");
        expect(status).toBe(403);
    });

    it("logs an unexpected error and hides its details from the client", async () => {
        requireAuthThrows(new Error('connect ECONNREFUSED db.internal:5432 (table "UserSession")'));
        const errors = captureErrors();

        const { status, body } = await call(buildApp("lo"), "/api/me");

        expect(status).toBe(500);
        expect(body).toEqual({ success: false, message: getAuthMiddlewareMessage("lo", "internalError") });
        expect(errors).toHaveLength(1);
        expect(String(errors[0]![0])).toContain("GET /api/me");
        expect(String(errors[0]![1])).toContain("ECONNREFUSED");
    });

    it("treats an AuthError with a 5xx code the same way", async () => {
        requireAuthThrows(new AuthError("Redis timeout", "INTERNAL_SERVER_ERROR"));
        const errors = captureErrors();

        const { status, body } = await call(buildApp("en"), "/api/me");

        expect(status).toBe(500);
        expect(body.message).toBe(getAuthMiddlewareMessage("en", "internalError"));
        expect(errors).toHaveLength(1);
    });

    it("lets a signed-in request through", async () => {
        signedInAs("USER");
        const { status, body } = await call(buildApp("en"), "/api/me");
        expect(status).toBe(200);
        expect(body).toEqual({ success: true, userId: "user-1" } as never);
    });
});

describe("REST sliding session", () => {
    const withRenewal = (renewedCookieMaxAge?: number) => {
        UserAuthMiddlewareHelper.requireAuth = (async () => ({
            userId: "user-1",
            role: "USER",
            deviceId: "device-1",
            sessionId: "session-1",
            deviceFingerprint: "fp",
            ...(renewedCookieMaxAge && { renewedCookieMaxAge }),
        })) as typeof UserAuthMiddlewareHelper.requireAuth;
    };
    const request = () => buildApp("en").request("/api/me", { headers: { cookie: "tok_auth=raw-token" } });

    it("sends the same session cookie again with the new max-age", async () => {
        withRenewal(2_592_000);
        const setCookie = (await request()).headers.get("set-cookie") ?? "";
        expect(setCookie).toContain("raw-token");
        expect(setCookie).toContain("Max-Age=2592000");
        expect(setCookie).toContain("HttpOnly");
    });

    it("sends no cookie when the session was not renewed", async () => {
        withRenewal();
        expect((await request()).headers.get("set-cookie")).toBeNull();
    });
});

describe("REST permissionProcedure", () => {
    it("rejects a role without the permission with 403 in the request's language", async () => {
        signedInAs("USER");
        const { status, body } = await call(buildApp("lo"), "/api/admin");
        expect(status).toBe(403);
        expect(body.message).toBe(getAuthMiddlewareMessage("lo", "noPermission"));
    });

    it("follows ROLE_PERMISSIONS, the same table tRPC uses", async () => {
        signedInAs("ADMIN");
        expect((await call(buildApp("en", "user:read"), "/api/admin")).status).toBe(200);
        expect((await call(buildApp("en", "user:update-role"), "/api/admin")).status).toBe(403);

        signedInAs("SUPER_ADMIN");
        expect((await call(buildApp("en", "user:update-role"), "/api/admin")).status).toBe(200);
    });

    it("never runs the permission check before sign-in", async () => {
        requireAuthThrows(new AuthError("Authentication token is missing.", "UNAUTHORIZED"));
        captureErrors();
        expect((await call(buildApp("en"), "/api/admin")).status).toBe(401);
    });
});
