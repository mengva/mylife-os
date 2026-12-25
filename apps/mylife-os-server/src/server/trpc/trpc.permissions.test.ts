import { describe, expect, it } from "bun:test";
import type { Locale } from "@workspace/shared/locale/common";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";
process.env.API_ORIGIN = "https://api.mylifeos.test";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [{ localizedInput, permissionProcedure, router, t }, { UserAuthMiddlewareHelper }, { getAdminUsersValidation }] =
    await Promise.all([
        import("./trpc.procedures"),
        import("@/server/utils/util.authMiiddleware"),
        import("@workspace/shared/schema/admin"),
    ]);

const byIdSchema = (locale: Locale) => getAdminUsersValidation(locale).zodValidationAdminUserById;

const testRouter = router({
    readUsers: permissionProcedure("user:read").query(() => "ok"),
    updateRole: permissionProcedure("user:update-role").mutation(() => "ok"),
    revoke: permissionProcedure("user:revoke-sessions")
        .use(localizedInput(byIdSchema))
        .input(byIdSchema("en"))
        .mutation(() => "ok"),
});

const makeCtx = (locale: Locale = "en") =>
    ({
        req: new Request("https://api.test/trpc/x"),
        getCookie: () => "token",
        authHeaders: { deviceId: "d", requestId: crypto.randomUUID(), timestamp: "1", signature: "s", algorithm: "" },
        canonicalRequest: { origin: "o", method: "GET", pathWithQuery: "/trpc/x", bodySha256: "" },
        deviceFingerprint: "f",
        userAgent: "ua",
        locale,
    }) as any;

/** Calls a procedure as a signed-in user with `role`; returns "ok" or the tRPC error code. */
const callAs = async (role: string, call: (caller: any) => Promise<unknown>, locale: Locale = "en") => {
    const result = await errorAs(role, call, locale);
    return typeof result === "string" ? result : result.code;
};

/** Like callAs, but returns the whole error ({ code, message }) or "ok". */
const errorAs = async (
    role: string,
    call: (caller: any) => Promise<unknown>,
    locale: Locale = "en"
): Promise<"ok" | { code?: string; message?: string }> => {
    const original = UserAuthMiddlewareHelper.requireAuth;
    UserAuthMiddlewareHelper.requireAuth = (async () => ({
        userId: "user-1",
        role,
        deviceId: "d",
        sessionId: "s",
        deviceFingerprint: "f",
    })) as unknown as typeof original;
    try {
        await call(t.createCallerFactory(testRouter)(makeCtx(locale)));
        return "ok";
    } catch (error) {
        return error as { code?: string; message?: string };
    } finally {
        UserAuthMiddlewareHelper.requireAuth = original;
    }
};

describe("permissionProcedure", () => {
    it("refuses USER with FORBIDDEN", async () => {
        expect(await callAs("USER", (c) => c.readUsers())).toBe("FORBIDDEN");
    });

    it("lets ADMIN read users but not change roles", async () => {
        expect(await callAs("ADMIN", (c) => c.readUsers())).toBe("ok");
        expect(await callAs("ADMIN", (c) => c.updateRole())).toBe("FORBIDDEN");
    });

    it("lets SUPER_ADMIN do both", async () => {
        expect(await callAs("SUPER_ADMIN", (c) => c.readUsers())).toBe("ok");
        expect(await callAs("SUPER_ADMIN", (c) => c.updateRole())).toBe("ok");
    });

    it("refuses an unknown role", async () => {
        expect(await callAs("VIEWER", (c) => c.readUsers())).toBe("FORBIDDEN");
    });
});

describe("localizedInput", () => {
    const firstMessage = (locale: Locale) =>
        byIdSchema(locale).safeParse({ userId: "not-a-uuid" }).error?.issues[0]?.message;

    it("returns the first validation error in the request's language", async () => {
        const en = await errorAs("ADMIN", (c) => c.revoke({ userId: "not-a-uuid" }), "en");
        const lo = await errorAs("ADMIN", (c) => c.revoke({ userId: "not-a-uuid" }), "lo");
        expect(en).toMatchObject({ code: "BAD_REQUEST", message: firstMessage("en") });
        expect(lo).toMatchObject({ code: "BAD_REQUEST", message: firstMessage("lo") });
        expect(firstMessage("lo")).not.toBe(firstMessage("en"));
    });

    it("checks the permission before the input", async () => {
        expect(await callAs("USER", (c) => c.revoke({ userId: "not-a-uuid" }), "lo")).toBe("FORBIDDEN");
    });

    it("lets valid input through", async () => {
        expect(await callAs("ADMIN", (c) => c.revoke({ userId: crypto.randomUUID() }))).toBe("ok");
    });
});
