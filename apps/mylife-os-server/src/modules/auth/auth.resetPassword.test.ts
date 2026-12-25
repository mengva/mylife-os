import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createPatcher, errorOf, fakeSockets } from "@/server/utils/util.testHelpers";
import { countUserSockets } from "@/server/utils/util.wsRegistry";

const [{ tRPCAuthServices }, { tRPCAuthRepository: repo }, { BcryptHelper }] = await Promise.all([
    import("./auth.services"),
    import("./auth.repository"),
    import("@/server/utils/util.bcrypt"),
]);

const USER = "550e8400-e29b-41d4-a716-446655440000";
const OTHER = "660e8400-e29b-41d4-a716-446655440001";
const FINGERPRINT = "a".repeat(64);
const { patch, restore } = createPatcher();
const sockets = fakeSockets();

const reset = () =>
    tRPCAuthServices.resetPassword(
        {
            getCookie: () => "reset-token", deviceFingerprint: FINGERPRINT, userAgent: "test-agent", locale: "en",
        } as unknown as Parameters<typeof tRPCAuthServices.resetPassword>[0],
        { code: "123456", password: "a-new-long-password", confirmPassword: "a-new-long-password" } as never,
    );

beforeEach(() => {
    patch(repo, "getPasswordResetSession", async () => ({
        userId: USER, email: "user@example.test", deviceFingerprint: FINGERPRINT, userAgent: "test-agent", isDecoy: false,
    }));
    patch(repo, "getPasswordResetOtp", async () => ({ otpHash: "otp-hash" }));
    patch(repo, "incrementPasswordResetAttempts", async () => 1);
    patch(repo, "deletePasswordResetOtp", async () => 1);
    patch(repo, "findActiveUserByIdAndEmail", async () => ({ id: USER }));
    patch(repo, "updatePasswordAndRevokeSessions", async () => undefined);
    patch(repo, "deletePasswordResetAttempts", async () => undefined);
    patch(repo, "deletePasswordResetSession", async () => undefined);
    patch(BcryptHelper, "bcryptCompare", async () => true);
    patch(BcryptHelper, "bcryptHash", async () => "new-hash");
    sockets.connect(USER);
    sockets.connect(USER);
    sockets.connect(OTHER);
});

afterEach(() => {
    restore();
    sockets.close();
});

describe("live connections after a password reset", () => {
    it("closes every connection of the user and nobody else's", async () => {
        expect((await reset()).response.success).toBe(true);
        expect(countUserSockets(USER)).toBe(0);
        expect(countUserSockets(OTHER)).toBe(1);
    });

    it("keeps them open when the code is wrong or the new password was not saved", async () => {
        patch(BcryptHelper, "bcryptCompare", async () => false);
        expect(await errorOf(reset())).toMatchObject({ code: "UNAUTHORIZED" });
        expect(countUserSockets(USER)).toBe(2);

        patch(BcryptHelper, "bcryptCompare", async () => true);
        patch(repo, "updatePasswordAndRevokeSessions", async () => { throw new Error("database is down"); });
        expect(await errorOf(reset())).toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
        expect(countUserSockets(USER)).toBe(2);
    });
});
