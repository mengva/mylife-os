import { describe, expect, it } from "bun:test";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";
process.env.API_ORIGIN = "https://api.mylifeos.test";

const [{ guestProcedure, protectedProcedure, router, t }, { UserAuthMiddlewareHelper }, { AuthError }] =
    await Promise.all([
        import("./trpc.procedures"),
        import("@/server/utils/util.authMiiddleware"),
        import("@/server/modules/auth/core/error/auth.error"),
    ]);

const testRouter = router({
    a: protectedProcedure.query(({ ctx }) => ctx.userInfo.userId),
    b: protectedProcedure.query(({ ctx }) => ctx.userInfo.userId),
    guest: guestProcedure.query(() => "guest-ok"),
});

const makeCtx = (req: Request, token = "token") =>
    ({
        req,
        getCookie: () => token,
        authHeaders: { deviceId: "d", requestId: "r", timestamp: "1", signature: "s", algorithm: "" },
        canonicalRequest: { origin: "o", method: "GET", pathWithQuery: "/trpc/a,b?batch=1", bodySha256: "" },
        deviceFingerprint: "f",
        userAgent: "ua",
        locale: "en",
    }) as any;

/**
 * Stubs requireAuth like the real one: the replay guard accepts a request id only once.
 */
const stubRequireAuth = () => {
    const original = UserAuthMiddlewareHelper.requireAuth;
    const seen = new Set<string>();
    let calls = 0;
    UserAuthMiddlewareHelper.requireAuth = (async (params: { requestId: string }) => {
        calls++;
        if (seen.has(params.requestId)) throw new AuthError("replayed", "UNAUTHORIZED");
        seen.add(params.requestId);
        return { userId: "user-1", role: "USER", deviceId: "d", sessionId: "s", deviceFingerprint: "f" };
    }) as unknown as typeof original;
    return {
        calls: () => calls,
        restore: () => {
            UserAuthMiddlewareHelper.requireAuth = original;
        },
    };
};

describe("protectedProcedure in a tRPC batch", () => {
    it("checks auth once per request, so every procedure of the batch passes", async () => {
        const stub = stubRequireAuth();
        try {
            const caller = t.createCallerFactory(testRouter)(makeCtx(new Request("https://api.test/trpc/a,b?batch=1")));
            const results = await Promise.all([caller.a(), caller.b()]);
            expect(results).toEqual(["user-1", "user-1"]);
            expect(stub.calls()).toBe(1);
        } finally {
            stub.restore();
        }
    });

    it("shares the check between a guest and a protected procedure in one batch", async () => {
        const stub = stubRequireAuth();
        try {
            const caller = t.createCallerFactory(testRouter)(
                makeCtx(new Request("https://api.test/trpc/guest,a?batch=1"))
            );
            const [guest, protectedResult] = await Promise.allSettled([caller.guest(), caller.a()]);
            // Signed in: the guest procedure refuses (already authenticated) ...
            expect(guest.status).toBe("rejected");
            expect((guest as PromiseRejectedResult).reason?.code).toBe("BAD_REQUEST");
            // ... and it no longer uses up the request id, so the protected one still passes.
            expect(protectedResult).toEqual({ status: "fulfilled", value: "user-1" });
            expect(stub.calls()).toBe(1);
        } finally {
            stub.restore();
        }
    });

    it("lets a guest procedure through without checking when there is no cookie", async () => {
        const stub = stubRequireAuth();
        try {
            const caller = t.createCallerFactory(testRouter)(
                makeCtx(new Request("https://api.test/trpc/guest"), "")
            );
            expect(await caller.guest()).toBe("guest-ok");
            expect(stub.calls()).toBe(0);
        } finally {
            stub.restore();
        }
    });

    it("still checks every separate request", async () => {
        const stub = stubRequireAuth();
        try {
            const factory = t.createCallerFactory(testRouter);
            await factory(makeCtx(new Request("https://api.test/trpc/a"))).a();
            await expect(factory(makeCtx(new Request("https://api.test/trpc/b"))).b()).rejects.toThrow();
            expect(stub.calls()).toBe(2);
        } finally {
            stub.restore();
        }
    });
});
