import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";
import { AUTH_TOKEN_NAME } from "@/server/utils/util.variable";

const [
    { tRPCAuthServices },
    { tRPCAuthRepository: repo },
    { SessionHelper },
    { BcryptHelper },
    { DeviceCryptoHelper },
] = await Promise.all([
    import("./auth.services"),
    import("./auth.repository"),
    import("@/server/utils/util.session"),
    import("@/server/utils/util.bcrypt"),
    import("@/server/utils/util.deviceCrypto"),
]);

const USER_ID = "550e8400-e29b-41d4-a716-446655440000";
const DEVICE_ID = "660e8400-e29b-41d4-a716-446655440001";
const USER_EMAIL = "user@example.test";

const { patch, restore } = createPatcher();
let sessionsCreated = 0;
let warn: ReturnType<typeof spyOn>;

const redisDown = async () => {
    throw new Error("The operation timed out.");
};

const signIn = () =>
    tRPCAuthServices.signIn(
        {
            getCookie: () => undefined,
            token: "",
            authToken: "",
            otpChallengeCookie: "",
            signInOtpCookie: "",
            deviceFingerprint: "a".repeat(64),
            deviceId: "",
            requestId: "",
            timestamp: Date.now(),
            signature: "",
            browserOrigin: "https://app.mylifeos.test",
            apiOrigin: "https://api.mylifeos.test",
            method: "POST",
            pathWithQuery: "/trpc/app.auth.signIn",
            bodySha256: "body-hash",
            userAgent: "test-agent",
            locale: "en",
            ipAddress: "127.0.0.1",
        },
        {
            email: USER_EMAIL,
            password: "password",
            deviceId: DEVICE_ID,
            clientTimestamp: Date.now(),
            clientNonce: "770e8400-e29b-41d4-a716-446655440002",
            deviceSignature: "valid-test-signature",
            deviceName: "Browser",
        },
    );

beforeEach(() => {
    sessionsCreated = 0;
    warn = spyOn(console, "warn").mockImplementation(() => undefined);
    const device = { id: DEVICE_ID, userId: USER_ID, publicKey: "test-public-key" };
    patch(repo, "incrementWithTtl", async () => 1);
    patch(repo, "deleteKey", async () => undefined);
    patch(repo, "findActiveUserWithCredentialsByEmail", async () => ({
        id: USER_ID,
        email: USER_EMAIL,
        userCredentials: { password: "password-hash" },
    }));
    patch(repo, "findTrustedDevice", async () => device);
    patch(repo, "touchTrustedDevice", async () => device);
    patch(repo, "revokeActiveSessionsOfDevice", async () => undefined);
    patch(SessionHelper, "createSession", async () => ({ session: {}, rawToken: `session-${++sessionsCreated}` }));
    patch(BcryptHelper, "bcryptCompare", async () => true);
    patch(DeviceCryptoHelper, "verifyEcdsaP256Signature", async () => true);
    patch(DeviceCryptoHelper, "checkAndRecordLoginNonce", async () => true);
});

afterEach(() => {
    restore();
    warn.mockRestore();
});

describe("trusted-device sign-in when Redis fails", () => {
    it("still signs in when only the rate limit reset fails, and logs one line", async () => {
        patch(repo, "deleteKey", redisDown);

        const result = await signIn();

        expect(result.response.data).toMatchObject({ deviceId: DEVICE_ID });
        expect(result.cookies).toContainEqual(
            expect.objectContaining({ action: "set", name: AUTH_TOKEN_NAME, value: "session-1" }),
        );
        expect(warn.mock.calls).toEqual([
            ["[auth] could not reset the sign-in rate limit: The operation timed out."],
        ]);
    });

    it("refuses the sign-in when the email limit cannot be checked", async () => {
        patch(repo, "incrementWithTtl", redisDown);
        expect(await errorOf(signIn())).toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
        expect(sessionsCreated).toBe(0);
    });

    it("refuses the sign-in when the login nonce cannot be recorded", async () => {
        patch(DeviceCryptoHelper, "checkAndRecordLoginNonce", redisDown);
        expect(await errorOf(signIn())).toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
        expect(sessionsCreated).toBe(0);
    });
});
