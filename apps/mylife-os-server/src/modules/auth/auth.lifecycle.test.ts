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
] = await Promise.all([
    import("./auth.services"),
    import("./auth.repository"),
    import("@/server/utils/util.session"),
    import("@/server/utils/util.bcrypt"),
    import("@/server/utils/util.deviceCrypto"),
    import("@/server/utils/util.variable"),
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
        replace(repo, "revokeActiveSessionsOfDevice", async () => undefined);
        replace(repo, "findTrustedDevice", async () => trustedDevice);
        replace(repo, "touchTrustedDevice", async () => trustedDevice);
        replace(SessionHelper, "createSession", async () => ({
            session: {},
            rawToken: `session-${++sessionCount}`,
        }));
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

            cookieValues[AUTH_TOKEN_NAME] = "session-1";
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
            });

            expect(trustedSignIn.response.data).toMatchObject({ deviceId: DEVICE_ID });
            expect(trustedSignIn.response.data).not.toHaveProperty("requiresOtp");
            expect(sessionCount).toBe(2);
        } finally {
            for (const restore of patches.reverse()) restore();
        }
    });
});
