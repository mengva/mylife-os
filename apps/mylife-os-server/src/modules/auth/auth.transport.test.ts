import { describe, expect, it } from "bun:test";
import { Hono } from "hono";
import type { AppEnv } from "@/server/server/trpc/trpc.context";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";
process.env.API_ORIGIN = "https://api.mylifeos.test";
process.env.CORS_ORIGIN = "https://app.mylifeos.test";

const [
    { restAuthRouter },
    { tRPCUserAuthRouter },
    { getAuthContextKeys },
    { getAuthParamsFromHono },
    { tRPCAuthServices },
    { UserAuthMiddlewareHelper },
    { AUTH_TOKEN_NAME, OTP_CHALLENGE_TOKEN_NAME },
] = await Promise.all([
    import("./rest/auth.router"),
    import("./trpc/auth.router"),
    import("@/server/server/trpc/trpc.procedures"),
    import("@/server/middleware/middleware.authREST"),
    import("./auth.services"),
    import("@/server/utils/util.authMiiddleware"),
    import("@/server/utils/util.variable"),
]);

const expectedOperations = [
    ["GET", "/session", "getSession"],
    ["POST", "/signIn", "signIn"],
    ["POST", "/verifyOtp", "verifyOtp"],
    ["POST", "/resendOtp", "resendOtp"],
    ["POST", "/revokeDevice", "revokeDevice"],
    ["POST", "/signOut", "signOut"],
    ["POST", "/sendCodeSignInOTP", "sendCodeSignInOTP"],
    ["POST", "/resendCodeSignInOTP", "resendCodeSignInOTP"],
    ["POST", "/signInOTP", "signInOTP"],
] as const;

const createTRPCContext = (cookieEvents: Array<Record<string, unknown>> = []) => ({
    getCookie: () => undefined,
    setCookie: (name: string, value: string, options?: unknown) =>
        cookieEvents.push({ action: "set", name, value, options }),
    deleteCookie: (name: string) => cookieEvents.push({ action: "clear", name }),
    ip: "127.0.0.1",
    deviceFingerprint: "device-fingerprint",
    userAgent: "test-agent",
    userInfo: {},
    locale: "en",
    corsOrigin: "https://app.mylifeos.test",
    authHeaders: {
        deviceId: "",
        requestId: "",
        timestamp: "",
        signature: "",
        algorithm: "",
    },
    canonicalRequest: {
        origin: "https://api.mylifeos.test",
        method: "POST",
        pathWithQuery: "/trpc/app.auth.signIn",
        bodySha256: "body-hash",
    },
});

describe("REST and tRPC auth transport contract", () => {
    it("exposes the same auth operations through both transports", () => {
        const restOperations = Array.from(
            new Set(restAuthRouter.routes.map((route) => `${route.method} ${route.path}`)),
        ).sort();
        const trpcOperations = Object.keys(tRPCUserAuthRouter._def.procedures);
        const expectedRESTOperations = expectedOperations
            .map(([method, path]) => `${method} ${path}`)
            .sort();

        expect(restOperations).toEqual(expectedRESTOperations);
        expect(trpcOperations.sort()).toEqual(
            expectedOperations.map(([, , name]) => name).sort(),
        );
    });

    it("rejects invalid sign-in input consistently at each transport boundary", async () => {
        const restResponse = await restAuthRouter.request("/signIn", {
            method: "POST",
            headers: {
                "content-type": "application/json",
                origin: "https://app.mylifeos.test",
            },
            body: JSON.stringify({ email: "", password: "" }),
        });
        const restBody = (await restResponse.json()) as {
            success?: boolean;
            errors?: unknown[];
        };

        const caller = tRPCUserAuthRouter.createCaller(createTRPCContext() as never);
        const trpcError = caller.signIn({ email: "", password: "" } as never);

        expect(restResponse.status).toBe(400);
        expect(restBody.success).toBe(false);
        expect(restBody.errors?.length).toBeGreaterThan(0);
        await expect(trpcError).rejects.toMatchObject({ code: "BAD_REQUEST" });
    });

    it("uses the API origin for both transports' protected-request signatures", async () => {
        const trpcParams = getAuthContextKeys(createTRPCContext() as never);
        const app = new Hono<AppEnv>();
        app.get("/auth-params", async (c) =>
            c.json(await getAuthParamsFromHono(c)),
        );
        const restResponse = await app.request("/auth-params", {
            headers: {
                origin: "https://app.mylifeos.test",
                "x-device-id": "device-id",
                "x-request-id": "request-id",
                "x-timestamp": "123",
                "x-signature": "signature",
            },
        });
        const restParams = (await restResponse.json()) as { origin: string };

        expect(trpcParams.origin).toBe("https://api.mylifeos.test");
        expect(restParams.origin).toBe("https://api.mylifeos.test");
    });

    it("returns matching sign-in and sign-out results and cookie operations", async () => {
        const mutableServices = tRPCAuthServices as unknown as Record<string, unknown>;
        const originalSignIn = mutableServices.signIn;
        const originalSignOut = mutableServices.signOut;
        mutableServices.signIn = async () => ({
            response: {
                success: true,
                message: "OTP required",
                data: { requiresOtp: true },
            },
            cookies: [{
                action: "set",
                name: OTP_CHALLENGE_TOKEN_NAME,
                value: "otp-cookie-value",
                maxAge: 300,
            }],
        });
        mutableServices.signOut = async () => ({
            response: { success: true, message: "Signed out", data: {} },
            cookies: [{ action: "clear", name: AUTH_TOKEN_NAME }],
        });

        try {
            const signInInput = {
                email: "user@example.test",
                password: "password123",
                deviceName: "Test browser",
            };
            const restSignIn = await restAuthRouter.request("/signIn", {
                method: "POST",
                headers: {
                    "content-type": "application/json",
                    origin: "https://app.mylifeos.test",
                },
                body: JSON.stringify(signInInput),
            });
            const restSignInBody = await restSignIn.json();
            const trpcSignInCookies: Array<Record<string, unknown>> = [];
            const trpcCaller = tRPCUserAuthRouter.createCaller(
                createTRPCContext(trpcSignInCookies) as never,
            );
            const trpcSignIn = await trpcCaller.signIn(signInInput as never);

            expect(restSignIn.status).toBe(200);
            expect(restSignInBody).toEqual(trpcSignIn);
            expect(restSignIn.headers.get("set-cookie")).toContain(
                `${OTP_CHALLENGE_TOKEN_NAME}=otp-cookie-value`,
            );
            expect(trpcSignInCookies).toContainEqual(expect.objectContaining({
                action: "set",
                name: OTP_CHALLENGE_TOKEN_NAME,
                value: "otp-cookie-value",
            }));

            const restSignOut = await restAuthRouter.request("/signOut", {
                method: "POST",
            });
            const restSignOutBody = await restSignOut.json();
            const trpcSignOutCookies: Array<Record<string, unknown>> = [];
            const trpcSignOut = await tRPCUserAuthRouter
                .createCaller(createTRPCContext(trpcSignOutCookies) as never)
                .signOut();

            expect(restSignOutBody).toEqual(trpcSignOut);
            expect(restSignOut.headers.get("set-cookie")).toContain(`${AUTH_TOKEN_NAME}=`);
            expect(trpcSignOutCookies).toContainEqual({
                action: "clear",
                name: AUTH_TOKEN_NAME,
            });
        } finally {
            mutableServices.signIn = originalSignIn;
            mutableServices.signOut = originalSignOut;
        }
    });

    it("dispatches all nine operations to the same service contract", async () => {
        const mutableServices = tRPCAuthServices as unknown as Record<string, unknown>;
        const mutableMiddleware = UserAuthMiddlewareHelper as unknown as Record<string, unknown>;
        const originals = new Map<string, unknown>();
        const calls: string[] = [];
        const operationNames = expectedOperations.map(([, , name]) => name);

        for (const name of operationNames) {
            const serviceName = name === "getSession" ? "session" : name;
            originals.set(serviceName, mutableServices[serviceName]);
            mutableServices[serviceName] = async () => {
                calls.push(name);
                return {
                    response: {
                        success: true,
                        message: name,
                        data: { operation: name },
                    },
                    cookies: [],
                };
            };
        }

        originals.set("requireAuth", mutableMiddleware.requireAuth);
        originals.set("preventReAuth", mutableMiddleware.preventReAuth);
        mutableMiddleware.requireAuth = async () => ({
            userId: "550e8400-e29b-41d4-a716-446655440000",
            role: "USER",
            deviceId: "660e8400-e29b-41d4-a716-446655440001",
            sessionId: "test-session",
            deviceFingerprint: "device-fingerprint",
        });
        mutableMiddleware.preventReAuth = async () => undefined;

        const inputs: Record<string, unknown> = {
            signIn: { email: "user@example.test", password: "password123" },
            verifyOtp: {
                otp: "123456",
                publicKey: "a-valid-test-public-key-with-more-than-32-characters",
                publicKeyAlgorithm: "ECDSA_P256_SHA256",
            },
            revokeDevice: { deviceId: "660e8400-e29b-41d4-a716-446655440001" },
            sendCodeSignInOTP: { email: "user@example.test" },
            signInOTP: { code: "123456", deviceName: "Test browser" },
        };
        const restPaths: Record<string, string> = {
            getSession: "/session",
            signIn: "/signIn",
            verifyOtp: "/verifyOtp",
            resendOtp: "/resendOtp",
            revokeDevice: "/revokeDevice",
            signOut: "/signOut",
            sendCodeSignInOTP: "/sendCodeSignInOTP",
            resendCodeSignInOTP: "/resendCodeSignInOTP",
            signInOTP: "/signInOTP",
        };
        const trpcNames: Record<string, string> = {
            getSession: "getSession",
            signIn: "signIn",
            verifyOtp: "verifyOtp",
            resendOtp: "resendOtp",
            revokeDevice: "revokeDevice",
            signOut: "signOut",
            sendCodeSignInOTP: "sendCodeSignInOTP",
            resendCodeSignInOTP: "resendCodeSignInOTP",
            signInOTP: "signInOTP",
        };

        try {
            const caller = tRPCUserAuthRouter.createCaller(
                createTRPCContext() as never,
            ) as unknown as Record<string, (...args: unknown[]) => Promise<unknown>>;

            for (const operation of operationNames) {
                const input = inputs[operation];
                const procedure = caller[trpcNames[operation]!];
                if (!procedure) {
                    throw new Error(`Missing tRPC auth procedure for ${operation}`);
                }
                const method = operation === "getSession" ? "GET" : "POST";
                const restResponse = await restAuthRouter.request(restPaths[operation]!, {
                    method,
                    headers: {
                        ...(input ? { "content-type": "application/json" } : {}),
                        origin: "https://app.mylifeos.test",
                    },
                    ...(input ? { body: JSON.stringify(input) } : {}),
                });
                const restResult = await restResponse.json();
                const trpcResult = input
                    ? await procedure(input)
                    : await procedure();

                expect(restResponse.status).toBe(200);
                expect(restResult).toEqual(trpcResult);
            }

            expect(calls).toEqual(operationNames.flatMap((name) => [name, name]));
        } finally {
            for (const [name, original] of originals) {
                if (name === "requireAuth" || name === "preventReAuth") {
                    mutableMiddleware[name] = original;
                } else {
                    mutableServices[name] = original;
                }
            }
        }
    });
});
