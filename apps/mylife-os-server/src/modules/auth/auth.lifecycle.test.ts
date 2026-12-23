import { describe, expect, it } from "bun:test";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";
process.env.API_ORIGIN = "https://api.mylifeos.test";
process.env.CORS_ORIGIN = "https://app.mylifeos.test";

const [
    { tRPCAuthServices },
    { tRPCAuthRepository: repo },
    { SessionHelper },
    { BcryptHelper },
    { DeviceCryptoHelper },
    { AUTH_TOKEN_NAME, OTP_CHALLENGE_TOKEN_NAME },
    { UserAuthMiddlewareHelper },
    { EmailHelper },
] = await Promise.all([
    import("./auth.services"),
    import("./auth.repository"),
    import("@/server/utils/util.session"),
    import("@/server/utils/util.bcrypt"),
    import("@/server/utils/util.deviceCrypto"),
    import("@/server/utils/util.variable"),
    import("@/server/utils/util.authMiiddleware"),
    import("@/server/utils/util.email"),
]);

const USER_ID = "550e8400-e29b-41d4-a716-446655440000";
const DEVICE_ID = "660e8400-e29b-41d4-a716-446655440001";
const USER_EMAIL = "user@example.test";
const BROWSER_ORIGIN = "https://app.mylifeos.test";
const FINGERPRINT = "a".repeat(64);

describe("password sign-in device trust lifecycle", () => {
    it("verifies a new device once, preserves trust on logout, then skips OTP", async () => {
        const patches: Array<() => void> = [];
        const replace = (target: object, key: string, value: unknown) => {
            const mutableTarget = target as Record<string, unknown>;
            const original = mutableTarget[key];
            mutableTarget[key] = value;
            patches.push(() => {
                mutableTarget[key] = original;
            });
        };

        const user = {
            id: USER_ID,
            email: USER_EMAIL,
            isActive: true,
            deletedAt: null,
            userCredentials: { password: "password-hash" },
        };
        const trustedDevice = {
            id: DEVICE_ID,
            userId: USER_ID,
            publicKey: "test-public-key",
            isTrusted: true,
            revokedAt: null,
        };
        let challenge: Record<string, any> | undefined;
        let rateCount = 0;
        let sessionCount = 0;
        let revokedSessionToken = "";
        const cookieValues: Record<string, string> = {};
        const authContext = {
            getCookie: (name: string) => cookieValues[name],
            token: "",
            authToken: "",
            otpChallengeCookie: "",
            signInOtpCookie: "",
            deviceFingerprint: FINGERPRINT,
            deviceId: "",
            requestId: "",
            timestamp: Date.now(),
            signature: "",
            browserOrigin: BROWSER_ORIGIN,
            apiOrigin: "https://api.mylifeos.test",
            method: "POST",
            pathWithQuery: "/trpc/app.auth.signIn",
            bodySha256: "body-hash",
            userAgent: "test-agent",
            locale: "en" as const,
            ipAddress: "127.0.0.1",
        };

        // Never send real email from a test (the code mail goes through SMTP otherwise).
        const sentMail: unknown[] = [];
        replace(EmailHelper, "transporter", () => ({ sendMail: async (mail: unknown) => void sentMail.push(mail) }));
        replace(repo, "incrementWithTtl", async () => ++rateCount);
        replace(repo, "deleteKey", async () => undefined);
        replace(repo, "findActiveUserWithCredentialsByEmail", async () => user);
        replace(repo, "createOtpChallenge", async (params: Record<string, any>) => {
            challenge = {
                id: "challenge-row-id",
                challengeId: params.challengeId,
                userId: USER_ID,
                deviceFingerprint: params.deviceFingerprint,
                userAgent: params.userAgent,
                otpHash: params.otpHash,
                expiresAt: params.expiresAt,
                attempts: 0,
                maxAttempts: 5,
                lastSentAt: params.now,
                verifiedAt: null,
                usedAt: null,
                user,
            };
        });
        replace(repo, "setOtpChallenge", async () => undefined);
        replace(repo, "getOtpChallengeId", async () => challenge?.challengeId ?? null);
        replace(repo, "findChallengeWithUser", async () => challenge);
        replace(repo, "claimOtpAttempt", async () => ({ count: 1 }));
        replace(repo, "consumeChallengeAndTrustDevice", async () => ({
            user,
            device: trustedDevice,
        }));
        replace(repo, "deleteOtpChallenge", async () => undefined);
        // signIn expires the previous challenge; without this the test would reach the real database.
        replace(repo, "expireUnusedChallenge", async () => undefined);
        replace(repo, "revokeActiveSessionsOfDevice", async () => undefined);
        replace(repo, "findTrustedDevice", async () => trustedDevice);
        replace(repo, "touchTrustedDevice", async () => trustedDevice);
        const sessionsCreated: Array<{ isPersistent?: boolean }> = [];
        replace(SessionHelper, "createSession", async (params: { isPersistent?: boolean }) => {
            sessionsCreated.push(params);
            return { session: {}, rawToken: `session-${++sessionCount}` };
        });
        const authCookie = (result: { cookies: Array<{ action: string; name: string; maxAge?: number }> }) =>
            result.cookies.find((cookie) => cookie.action === "set" && cookie.name === AUTH_TOKEN_NAME);
        replace(SessionHelper, "revokeSessionByToken", async (token: string) => {
            revokedSessionToken = token;
        });
        replace(BcryptHelper, "bcryptHash", async () => "otp-hash");
        replace(BcryptHelper, "bcryptCompare", async () => true);
        replace(DeviceCryptoHelper, "isValidSpkiPublicKey", async () => true);
        replace(DeviceCryptoHelper, "verifyEcdsaP256Signature", async () => true);
        replace(DeviceCryptoHelper, "checkAndRecordLoginNonce", async () => true);
        replace(tRPCAuthServices, "sendOtpEmail", async () => undefined);

        try {
            const initialSignIn = await tRPCAuthServices.signIn(
                authContext,
                { email: USER_EMAIL, password: "password", deviceName: "Browser" },
            );
            expect(initialSignIn.response.data).toMatchObject({ requiresOtp: true });
            expect(initialSignIn.cookies.some((cookie) =>
                cookie.action === "set" && cookie.name === OTP_CHALLENGE_TOKEN_NAME,
            )).toBe(true);

            cookieValues[OTP_CHALLENGE_TOKEN_NAME] = "otp-challenge-token";
            const verifiedSignIn = await tRPCAuthServices.verifyOtp(
                authContext,
                {
                    otp: "123456",
                    publicKey: "valid-test-public-key",
                    publicKeyAlgorithm: "ECDSA_P256_SHA256",
                    deviceName: "Browser",
                },
            );
            expect(verifiedSignIn.response.success).toBe(true);
            expect(verifiedSignIn.response.data).toMatchObject({ deviceId: DEVICE_ID });
            // No rememberMe sent (older client): remembered, cookie kept for 30 days.
            expect(sessionsCreated[0]).toMatchObject({ isPersistent: true });
            expect(authCookie(verifiedSignIn)?.maxAge).toBe(30 * 24 * 60 * 60);

            cookieValues[AUTH_TOKEN_NAME] = "session-1";
            // The browser proves it owns the session (token + device signature)
            replace(UserAuthMiddlewareHelper, "requireAuth", async () => ({
                userId: USER_ID,
                role: "USER",
                deviceId: DEVICE_ID,
                sessionId: "session-row-1",
                deviceFingerprint: FINGERPRINT,
            }));
            await tRPCAuthServices.signOut(authContext);
            expect(revokedSessionToken).toBe("session-1");

            const trustedSignIn = await tRPCAuthServices.signIn(authContext, {
                email: USER_EMAIL,
                password: "password",
                deviceId: DEVICE_ID,
                clientTimestamp: Date.now(),
                clientNonce: "770e8400-e29b-41d4-a716-446655440002",
                deviceSignature: "valid-test-signature",
                deviceName: "Browser",
                rememberMe: false,
            });

            expect(trustedSignIn.response.data).toMatchObject({ deviceId: DEVICE_ID });
            // "Remember me" not ticked: short session and a cookie that ends with the browser.
            expect(sessionsCreated[1]).toMatchObject({ isPersistent: false });
            expect(authCookie(trustedSignIn)).toBeDefined();
            expect(authCookie(trustedSignIn)?.maxAge).toBeUndefined();
            expect(trustedSignIn.response.data).not.toHaveProperty("requiresOtp");
            expect(sessionCount).toBe(2);
        } finally {
            for (const restore of patches.reverse()) restore();
        }
    });
});

describe("sign-out and re-authentication with a stale or copied cookie", () => {
    const makeContext = (cookieValues: Record<string, string>) => ({
        getCookie: (name: string) => cookieValues[name],
        token: cookieValues[AUTH_TOKEN_NAME] ?? "",
        authToken: cookieValues[AUTH_TOKEN_NAME] ?? "",
        otpChallengeCookie: "",
        signInOtpCookie: "",
        deviceFingerprint: FINGERPRINT,
        deviceId: DEVICE_ID,
        requestId: "880e8400-e29b-41d4-a716-446655440003",
        timestamp: Date.now(),
        signature: "signature",
        browserOrigin: BROWSER_ORIGIN,
        apiOrigin: "https://api.mylifeos.test",
        method: "POST",
        pathWithQuery: "/trpc/app.auth.signOut",
        bodySha256: "body-hash",
        userAgent: "test-agent",
        locale: "en" as const,
        ipAddress: "127.0.0.1",
    });

    const withPatches = async (
        setup: (replace: (target: object, key: string, value: unknown) => void) => void,
        run: () => Promise<void>,
    ) => {
        const patches: Array<() => void> = [];
        setup((target, key, value) => {
            const mutableTarget = target as Record<string, unknown>;
            const original = mutableTarget[key];
            mutableTarget[key] = value;
            patches.push(() => {
                mutableTarget[key] = original;
            });
        });
        try {
            await run();
        } finally {
            for (const restore of patches.reverse()) restore();
        }
    };

    it("clears an invalid cookie without revoking any session", async () => {
        let revokedSessionToken = "";
        await withPatches(
            (replace) => {
                replace(UserAuthMiddlewareHelper, "requireAuth", async () => {
                    throw new Error("invalid session");
                });
                replace(SessionHelper, "revokeSessionByToken", async (token: string) => {
                    revokedSessionToken = token;
                });
            },
            async () => {
                const result = await tRPCAuthServices.signOut(
                    makeContext({ [AUTH_TOKEN_NAME]: "tampered-token" }),
                );
                expect(result.response.success).toBe(true);
                expect(result.cookies).toContainEqual({ action: "clear", name: AUTH_TOKEN_NAME });
                expect(revokedSessionToken).toBe("");
            },
        );
    });

    it("clears the cookie and revokes the session when the browser proves ownership", async () => {
        let revokedSessionToken = "";
        await withPatches(
            (replace) => {
                replace(UserAuthMiddlewareHelper, "requireAuth", async () => ({
                    userId: USER_ID,
                    role: "USER",
                    deviceId: DEVICE_ID,
                    sessionId: "session-row-1",
                    deviceFingerprint: FINGERPRINT,
                }));
                replace(SessionHelper, "revokeSessionByToken", async (token: string) => {
                    revokedSessionToken = token;
                });
            },
            async () => {
                const result = await tRPCAuthServices.signOut(
                    makeContext({ [AUTH_TOKEN_NAME]: "valid-token" }),
                );
                expect(result.cookies).toContainEqual({ action: "clear", name: AUTH_TOKEN_NAME });
                expect(revokedSessionToken).toBe("valid-token");
            },
        );
    });

    it("blocks a second sign-in only when the restored cookie is a proven, valid session", async () => {
        const params = {
            token: "restored-token",
            deviceFingerprint: FINGERPRINT,
            deviceId: DEVICE_ID,
            requestId: "990e8400-e29b-41d4-a716-446655440004",
            timestamp: String(Date.now()),
            signature: "signature",
            origin: "https://api.mylifeos.test",
            method: "POST",
            pathWithQuery: "/trpc/app.auth.signIn",
            bodySha256: "body-hash",
            locale: "en" as const,
        };

        await withPatches(
            (replace) => {
                replace(UserAuthMiddlewareHelper, "requireAuth", async () => ({
                    userId: USER_ID,
                    role: "USER",
                    deviceId: DEVICE_ID,
                    sessionId: "session-row-1",
                    deviceFingerprint: FINGERPRINT,
                }));
            },
            async () => {
                await expect(UserAuthMiddlewareHelper.preventReAuth(params)).rejects.toThrow();
            },
        );

        await withPatches(
            (replace) => {
                replace(UserAuthMiddlewareHelper, "requireAuth", async () => {
                    throw new Error("invalid session");
                });
            },
            async () => {
                await expect(UserAuthMiddlewareHelper.preventReAuth(params)).resolves.toBeUndefined();
            },
        );
    });
});
