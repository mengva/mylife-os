import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import type { WSContext } from "hono/ws";
import { LOCALES } from "@workspace/shared/locale/common";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";
import { registerSocket, unregisterSocket } from "@/server/utils/util.wsRegistry";

// Loads the shared settings before the shared schemas read process.env (same as server.ts).
await import("@/server/config/config.env");

const [
    { blockNetwork, callProcedure, createCaller, SESSION_DEVICE, SESSION_USER, stubSession },
    { tRPCAuthServices: Auth },
    { tRPCAuthRepository: repo },
    { prisma },
    { BcryptHelper },
    { EmailHelper },
    { getAuthErrorMessage, getAuthSuccessMessage },
    { getAuthNoticeMailText },
    { getValidationLabel, getValidationMessage },
] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("./auth.services"),
    import("./auth.repository"),
    import("@/server/config/config.db"),
    import("@/server/utils/util.bcrypt"),
    import("@/server/utils/util.email"),
    import("@/server/locales/auth/locale.auth.login"),
    import("@/server/locales/auth/locale.auth.mail"),
    import("@workspace/shared/locale/auth"),
]);

// Every test goes through the real router and service, on accounts, counters and a mailbox in memory.

const EMAIL = "user@example.test";
const OLD = "Old-1!"; // made under the older 6-character rule
const NEW = "a-new-long-password";
const OTHER_USER = "66666666-6666-4666-8666-666666666666";

type Session = { userId: string; deviceId: string; revokedAt: Date | null };
interface UpdateSessions {
    where: { userId: string; deviceId: { not: string }; revokedAt: null };
    data: { revokedAt: Date };
}

const { patch, restore } = createPatcher();
let passwords: Record<string, string>;
let sessions: Session[];
let counters: Map<string, number>;
let mails: { to: string; subject: string; html: string }[];
let closed: string[];
let sockets: WSContext[];

const activeDevices = () => sessions.filter((session) => !session.revokedAt).map(({ deviceId }) => deviceId);

const connect = (userId: string, deviceId: string) => {
    const socket = { raw: undefined, close: () => void closed.push(deviceId) } as unknown as WSContext;
    registerSocket(socket, { userId, deviceId });
    sockets.push(socket);
};

const change = (input: object = {}, locale: (typeof LOCALES)[number] = "en") =>
    callProcedure(createCaller(locale), "auth.changePassword", { currentPassword: OLD, password: NEW, confirmPassword: NEW, ...input });

/** Nothing about the account is different. */
const expectNoChange = () => {
    expect(passwords[SESSION_USER]).toBe(`hash:${OLD}`);
    expect(activeDevices()).toEqual([SESSION_DEVICE, "laptop", "tablet"]);
    expect(closed).toEqual([]);
    expect(mails).toEqual([]);
};

beforeEach(() => {
    passwords = { [SESSION_USER]: `hash:${OLD}`, [OTHER_USER]: `hash:${OLD}` };
    sessions = [
        { userId: SESSION_USER, deviceId: SESSION_DEVICE, revokedAt: null },
        { userId: SESSION_USER, deviceId: "laptop", revokedAt: null },
        { userId: OTHER_USER, deviceId: "tablet", revokedAt: null },
    ];
    counters = new Map();
    mails = [];
    closed = [];
    sockets = [];
    for (const { userId, deviceId } of sessions) connect(userId, deviceId);

    blockNetwork(patch);
    stubSession(patch);
    patch(console, "error", mock(() => undefined));
    patch(BcryptHelper, "bcryptHash", async (value: string) => `hash:${value}`);
    patch(BcryptHelper, "bcryptCompare", async (value: string, hash: string) => hash === `hash:${value}`);
    patch(repo, "incrementWithTtl", async (key: string) => {
        counters.set(key, (counters.get(key) ?? 0) + 1);
        return counters.get(key);
    });
    patch(repo, "deleteKey", async (key: string) => void counters.delete(key));
    patch(EmailHelper, "transporter", () => ({ sendMail: async (mail: (typeof mails)[number]) => void mails.push(mail) }));
    patch(prisma.user, "findFirst", async ({ where }: { where: { id: string } }) => ({
        id: where.id, email: EMAIL, userCredentials: { password: passwords[where.id] },
    }));
    patch(prisma.userCredentials, "updateMany", async ({ where, data }: { where: { userId: string; password: string }; data: { password: string } }) => {
        if (passwords[where.userId] !== where.password) return { count: 0 };
        passwords[where.userId] = data.password;
        return { count: 1 };
    });
    patch(prisma.userSession, "updateMany", async ({ where, data }: UpdateSessions) => {
        const found = sessions.filter((s) => s.userId === where.userId && s.deviceId !== where.deviceId.not && !s.revokedAt);
        found.forEach((session) => (session.revokedAt = data.revokedAt));
        return { count: found.length };
    });
    patch(prisma, "$transaction", async (run: (tx: unknown) => unknown) => run(prisma));
});

afterEach(() => {
    restore();
    sockets.forEach(unregisterSocket);
});

describe("changing the password", () => {
    it("saves the new one and answers in the user's language", async () => {
        for (const locale of LOCALES) {
            passwords[SESSION_USER] = `hash:${OLD}`;
            expect(await change({}, locale)).toMatchObject({ success: true, message: getAuthSuccessMessage(locale, "passwordChanged") });
            expect(passwords).toEqual({ [SESSION_USER]: `hash:${NEW}`, [OTHER_USER]: `hash:${OLD}` });
        }
    });

    it("signs out every other device of the user, and keeps this one and other people signed in", async () => {
        await change();
        expect(activeDevices()).toEqual([SESSION_DEVICE, "tablet"]);
        expect(closed).toEqual(["laptop"]);
    });

    it("tells the user by email, without a password in it", async () => {
        for (const locale of LOCALES) {
            passwords[SESSION_USER] = `hash:${OLD}`;
            mails = [];
            await change({}, locale);
            expect(mails).toHaveLength(1);
            expect(mails[0]).toMatchObject({ to: EMAIL, subject: getAuthNoticeMailText(locale, "passwordChanged").subject });
            expect(mails[0]!.html).not.toContain(NEW);
            expect(mails[0]!.html).not.toContain(OLD);
        }
    });

    it("is saved also when the email cannot be sent", async () => {
        patch(EmailHelper, "transporter", () => ({
            sendMail: async () => {
                throw new Error("mail is down");
            },
        }));
        expect(await change()).toMatchObject({ success: true });
        expect(passwords[SESSION_USER]).toBe(`hash:${NEW}`);
    });
});

describe("a change that is refused", () => {
    it("needs the current password, and says so at its field in the user's language", async () => {
        for (const locale of LOCALES) {
            const message = getAuthErrorMessage(locale, "currentPasswordWrong");
            const error = await errorOf(change({ currentPassword: "wrong" }, locale));
            // UNAUTHORIZED would make the web app think that the session has ended.
            expect(error).toMatchObject({ code: "BAD_REQUEST", message, cause: { fieldErrors: { currentPassword: message } } });
        }
        expectNoChange();
    });

    it("after 5 wrong tries, also with the right password", async () => {
        for (let i = 0; i < 5; i++) expect(await errorOf(change({ currentPassword: "wrong" }))).toMatchObject({ code: "BAD_REQUEST" });
        expect(await errorOf(change())).toMatchObject({ code: "TOO_MANY_REQUESTS" });
        expectNoChange();
    });

    it("counts tries at the same moment one by one", async () => {
        const errors = await Promise.all(Array.from({ length: 8 }, () => errorOf(change({ currentPassword: "wrong" }))));
        expect(errors.filter((error) => error?.code === "TOO_MANY_REQUESTS")).toHaveLength(3);
    });

    it("starts counting again after a right password", async () => {
        for (let i = 0; i < 4; i++) await errorOf(change({ currentPassword: "wrong" }));
        await change();
        expect(counters.size).toBe(0);
    });

    it("when the tries cannot be counted", async () => {
        patch(repo, "incrementWithTtl", async () => {
            throw new Error("redis is down at 10.0.0.1");
        });
        const error = await errorOf(change());
        expect(error).toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
        expect(error?.message).not.toContain("redis");
        expectNoChange();
    });

    it("when the password was reset at the same moment: the reset stays", async () => {
        patch(BcryptHelper, "bcryptHash", async (value: string) => {
            passwords[SESSION_USER] = "hash:from-the-reset";
            return `hash:${value}`;
        });
        expect(await errorOf(change())).toMatchObject({ code: "BAD_REQUEST" });
        expect(passwords[SESSION_USER]).toBe("hash:from-the-reset");
        expect(closed).toEqual([]);
        expect(mails).toEqual([]);
    });

    it("for a caller who is not signed in", async () => {
        stubSession(patch, null);
        expect(await errorOf(change())).toMatchObject({ code: "UNAUTHORIZED" });
        expect(counters.size).toBe(0);
        expectNoChange();
    });

    it("for an input that breaks a rule, before a try is counted, in the user's language", async () => {
        for (const locale of LOCALES) {
            const label = (key: "currentPassword" | "password") => ({ label: getValidationLabel(locale, key) });
            const cases: [object, string][] = [
                [{ currentPassword: "" }, getValidationMessage(locale, "required", label("currentPassword"))],
                [{ password: "short-11-ch", confirmPassword: "short-11-ch-" }, getValidationMessage(locale, "minLength", { ...label("password"), min: 12 })],
                [{ confirmPassword: "another-long-password" }, getValidationMessage(locale, "confirmMismatch")],
                [{ currentPassword: NEW }, getValidationMessage(locale, "sameAsCurrent")],
            ];
            for (const [input, message] of cases) {
                expect(await errorOf(change(input, locale))).toMatchObject({ code: "BAD_REQUEST", message });
            }
        }
        expect(counters.size).toBe(0);
        expectNoChange();
    });

    it("for an account without a password", async () => {
        patch(prisma.user, "findFirst", async () => ({ id: SESSION_USER, email: EMAIL, userCredentials: null }));
        expect(await errorOf(change())).toMatchObject({ code: "BAD_REQUEST" });
        expectNoChange();
    });

    it("never asks for the password of another user", async () => {
        const findFirst = mock(async () => null);
        patch(prisma.user, "findFirst", findFirst);
        await errorOf(change({ userId: OTHER_USER }));
        expect(findFirst.mock.calls[0]).toEqual([expect.objectContaining({ where: { id: SESSION_USER, isActive: true, deletedAt: null } })] as never);
    });
});

it("the service refuses a request without a user, so it cannot be used without the session check", async () => {
    const request = Auth.changePassword({ locale: "en", deviceId: SESSION_DEVICE } as never, { currentPassword: OLD, password: NEW, confirmPassword: NEW });
    expect(await errorOf(request)).toMatchObject({ code: "UNAUTHORIZED" });
});
