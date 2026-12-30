import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { LOCALES, type Locale } from "@workspace/shared/locale/common";
import { createPatcher, errorOf, fakeSockets } from "@/server/utils/util.testHelpers";
import { countUserSockets } from "@/server/utils/util.wsRegistry";

const [{ tRPCAuthServices }, { tRPCAuthRepository: repo }, { BcryptHelper }, { EmailHelper }, { getAuthNoticeMailText }] = await Promise.all([
    import("./auth.services"),
    import("./auth.repository"),
    import("@/server/utils/util.bcrypt"),
    import("@/server/utils/util.email"),
    import("@/server/locales/auth/locale.auth.mail"),
]);

const USER = "550e8400-e29b-41d4-a716-446655440000";
const OTHER = "660e8400-e29b-41d4-a716-446655440001";
const EMAIL = "user@example.test";
const FINGERPRINT = "a".repeat(64);
const NEW_PASSWORD = "a-new-long-password";
const { patch, restore } = createPatcher();
const sockets = fakeSockets();

let mails: { to: string; subject: string; html: string }[];
let savedHashes: string[];

const reset = (locale: Locale = "en") =>
    tRPCAuthServices.resetPassword(
        {
            getCookie: () => "reset-token", deviceFingerprint: FINGERPRINT, userAgent: "test-agent", locale,
        } as unknown as Parameters<typeof tRPCAuthServices.resetPassword>[0],
        { code: "123456", password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD } as never,
    );

beforeEach(() => {
    mails = [];
    savedHashes = [];
    patch(EmailHelper, "transporter", () => ({ sendMail: async (mail: (typeof mails)[number]) => void mails.push(mail) }));
    patch(repo, "getPasswordResetSession", async () => ({
        userId: USER, email: EMAIL, deviceFingerprint: FINGERPRINT, userAgent: "test-agent", isDecoy: false,
    }));
    patch(repo, "getPasswordResetOtp", async () => ({ otpHash: "otp-hash" }));
    patch(repo, "incrementPasswordResetAttempts", async () => 1);
    patch(repo, "deletePasswordResetOtp", async () => 1);
    patch(repo, "findActiveUserByIdAndEmail", async () => ({ id: USER }));
    patch(repo, "updatePasswordAndRevokeSessions", async (_id: string, hash: string) => void savedHashes.push(hash));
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

describe("the notice by email", () => {
    it("tells the user in their language, once and without the password", async () => {
        for (const locale of LOCALES) {
            mails = [];
            await reset(locale);
            expect(mails).toHaveLength(1);
            expect(mails[0]).toMatchObject({ to: EMAIL, subject: getAuthNoticeMailText(locale, "passwordChanged").subject });
            expect(mails[0]!.html).not.toContain(NEW_PASSWORD);
        }
    });

    it("is not sent when nothing was changed", async () => {
        patch(repo, "updatePasswordAndRevokeSessions", async () => { throw new Error("database is down"); });
        expect(await errorOf(reset())).toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
        patch(repo, "findActiveUserByIdAndEmail", async () => null);
        expect(await errorOf(reset())).toMatchObject({ code: "UNAUTHORIZED" });
        patch(BcryptHelper, "bcryptCompare", async () => false);
        expect(await errorOf(reset())).toMatchObject({ code: "UNAUTHORIZED" });
        expect(mails).toEqual([]);
    });

    it("is not sent for an email without an account, also with the right code", async () => {
        patch(repo, "getPasswordResetSession", async () => ({
            userId: USER, email: EMAIL, deviceFingerprint: FINGERPRINT, userAgent: "test-agent", isDecoy: true,
        }));
        expect(await errorOf(reset())).toMatchObject({ code: "UNAUTHORIZED" });
        expect(mails).toEqual([]);
    });

    it("does not stop the reset when it cannot be sent", async () => {
        const logged = spyOn(console, "error").mockImplementation(() => undefined);
        patch(EmailHelper, "transporter", () => ({ sendMail: async () => { throw new Error("mail is down"); } }));
        try {
            expect((await reset()).response.success).toBe(true);
            expect(savedHashes).toEqual(["new-hash"]);
            expect(logged).toHaveBeenCalledTimes(1);
        } finally {
            logged.mockRestore();
        }
    });

    it("is sent also when cleaning up the used code fails", async () => {
        patch(repo, "deletePasswordResetSession", async () => { throw new Error("redis is down"); });
        await errorOf(reset());
        expect(savedHashes).toEqual(["new-hash"]);
        expect(mails).toHaveLength(1);
    });
});
