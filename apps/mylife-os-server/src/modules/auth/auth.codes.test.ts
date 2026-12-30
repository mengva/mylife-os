import { afterAll, afterEach, beforeEach, describe, expect, it, setSystemTime, spyOn } from "bun:test";
import type { WSContext } from "hono/ws";
import { createRedisClient, redis } from "@/server/lib/redis";
import { prisma } from "@/server/config/config.db";
import { BcryptHelper } from "@/server/utils/util.bcrypt";
import { DeviceCryptoHelper } from "@/server/utils/util.deviceCrypto";
import { EmailHelper } from "@/server/utils/util.email";
import { OtpHelper } from "@/server/utils/util.otp";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";
import {
    AUTH_TOKEN_NAME,
    OTP_CHALLENGE_TOKEN_NAME,
    RESET_TOKEN_NAME,
    SIGNIN_OTP_TOKEN_NAME,
} from "@/server/utils/util.variable";
import { registerSocket, unregisterSocket } from "@/server/utils/util.wsRegistry";
import { UserAuthMiddlewareHelper } from "@/server/utils/util.authMiiddleware";
import { tRPCAuthServices as Auth } from "./auth.services";

// Codes by email for a new device, for sign-in without a password and for a password reset, and what
// ends a session. The services and their queries are the real ones, on a small database, a Redis that
// forgets in time, and a mailbox, all in memory. Registration has its own file (auth.register.test.ts).

const USER = "550e8400-e29b-41d4-a716-446655440000";
const EMAIL = "user@example.test";
const UNKNOWN_EMAIL = "nobody@example.test";
const PASSWORD = "a-good-password";
const NEW_PASSWORD = "another-good-password";
const FINGERPRINT = "a".repeat(64);
const PUBLIC_KEY = "p".repeat(64);
const START = new Date("2026-12-29T08:00:00.000Z");

const { patch, restore } = createPatcher();

// ---------------------------------------------------------------- database

type Row = Record<string, unknown>;

const isMatch = (row: Row, where: Row): boolean =>
    Object.entries(where).every(([key, wanted]) => {
        const value = row[key] ?? null;
        if (wanted === undefined) return true;
        if (wanted === null || typeof wanted !== "object") return value === wanted;
        return Object.entries(wanted).every(([rule, limit]) => {
            if (rule === "mode") return true;
            if (rule === "equals") return String(value).toLowerCase() === String(limit).toLowerCase();
            if (rule === "not") return value !== limit;
            if (rule === "gt") return value !== null && value > limit;
            if (rule === "lt") return value !== null && value < limit;
            if (rule === "lte") return value !== null && value <= limit;
            throw new Error(`The test database does not know "${rule}"`);
        });
    });

const change = (row: Row, data: Row) => {
    for (const [key, value] of Object.entries(data)) {
        const step = value !== null && typeof value === "object" && "increment" in value ? Number(value.increment) : null;
        if (value !== undefined) row[key] = step === null ? value : Number(row[key]) + step;
    }
    return row;
};

const createTable = (name: "user" | "userDevice" | "userSession" | "userCredentials" | "deviceVerification", join: (row: Row) => Row = (row) => row) => {
    const rows: Row[] = [];
    const find = async ({ where }: { where: Row }) => {
        const row = rows.find((candidate) => isMatch(candidate, where));
        return row ? join({ ...row }) : null;
    };
    const updateMany = async ({ where, data }: { where: Row; data: Row }) => {
        const found = rows.filter((row) => isMatch(row, where));
        found.forEach((row) => change(row, data));
        return { count: found.length };
    };
    const create = async ({ data }: { data: Row }) => {
        // Empty columns are null, like in the real database.
        const row = { id: crypto.randomUUID(), createdAt: new Date(), revokedAt: null, usedAt: null, verifiedAt: null, ...data };
        rows.push(row);
        return { ...row };
    };
    const update = async (input: { where: Row; data: Row }) => {
        await updateMany(input);
        return find(input);
    };
    const upsert = async (input: { where: Row; update: Row; create: Row }) =>
        (await find(input)) ? update({ where: input.where, data: input.update }) : create({ data: input.create });
    for (const [method, run] of Object.entries({ findFirst: find, findUnique: find, updateMany, update, create, upsert })) {
        patch(prisma[name], method, run);
    }
    return rows;
};

let users: Row[];
let devices: Row[];
let sessions: Row[];
let credentials: Row[];

// ---------------------------------------------------------------- Redis, mail, time

/** A local stand-in for the Upstash REST API, so the real client is used and no test reaches the real Redis. */
const values = new Map<string, { value: string; until: number }>();

const runCommand = ([name = "", key = "", ...args]: string[]): string | number | null => {
    const saved = values.get(key);
    const entry = saved && saved.until > Date.now() ? saved : undefined;
    const secondsFromNow = (seconds: string | undefined) => Date.now() + Number(seconds) * 1000;
    switch (name.toLowerCase()) {
        case "get":
            return entry?.value ?? null;
        case "set":
            values.set(key, { value: args[0] ?? "", until: secondsFromNow(args[args.findIndex((arg) => arg.toLowerCase() === "ex") + 1]) });
            return "OK";
        case "del":
            values.delete(key);
            return entry ? 1 : 0;
        case "incr": {
            const count = Number(entry?.value ?? 0) + 1;
            values.set(key, { value: String(count), until: entry?.until ?? Infinity });
            return count;
        }
        case "expire":
            if (!entry || (args[1] === "NX" && entry.until !== Infinity)) return 0;
            entry.until = secondsFromNow(args[0]);
            return 1;
        default:
            throw new Error(`The test Redis does not know "${name}"`);
    }
};

const redisServer = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: async (request) => {
        const commands = (await request.json()) as unknown[][];
        return Response.json(commands.map((command) => ({ result: runCommand(command.map(String)) })));
    },
});
const localRedis = createRedisClient({ url: `http://127.0.0.1:${redisServer.port}`, token: "test-token" });

afterAll(() => redisServer.stop(true));

let mails: { to: string; html: string }[];
let isMailDown: boolean;
/** Set: every mail waits for this before it is sent, or fails with it. */
let mailWaits: Promise<void> | undefined;
let codesMade: number;
const lastCode = () => String(100_000 + codesMade);
const WRONG_CODE = "999999";

const wait = (seconds: number) => setSystemTime(new Date(Date.now() + seconds * 1000));

// ---------------------------------------------------------------- the browser

let jar: Record<string, string>;
/** What the server told the browser about its cookies: undefined = until the browser closes. */
let maxAges: Record<string, number | undefined>;
let errors: ReturnType<typeof spyOn>;

const context = (changes: object = {}) =>
    ({
        getCookie: (name: string) => jar[name],
        deviceFingerprint: FINGERPRINT,
        deviceId: "",
        userAgent: "test-agent",
        browserOrigin: "https://app.mylifeos.test",
        apiOrigin: "https://api.mylifeos.test",
        ipAddress: "127.0.0.1",
        locale: "en",
        ...changes,
    }) as unknown as Parameters<typeof Auth.signIn>[0];

/** Keeps the cookies of an answer, like a browser. */
const browse = async (request: ReturnType<typeof Auth.signOut>) => {
    const result = await request;
    for (const cookie of result.cookies) {
        if (cookie.action === "set") {
            jar[cookie.name] = cookie.value;
            maxAges[cookie.name] = cookie.maxAge;
        } else delete jar[cookie.name];
    }
    return result.response;
};

const isActive = (row: Row) => row.revokedAt === null;

beforeEach(async () => {
    setSystemTime(START);
    jar = {};
    maxAges = {};
    mails = [];
    isMailDown = false;
    mailWaits = undefined;
    codesMade = 0;
    errors = spyOn(console, "error").mockImplementation(() => undefined);

    users = createTable("user", (row) => ({ ...row, userCredentials: credentials.find((entry) => entry.userId === row.id) ?? null }));
    devices = createTable("userDevice");
    sessions = createTable("userSession");
    credentials = createTable("userCredentials");
    createTable("deviceVerification", (row) => ({ ...row, user: users.find((user) => user.id === row.userId) ?? null }));
    patch(prisma, "$transaction", async (run: (tx: unknown) => unknown) => run(prisma));
    values.clear();
    // Every command of the client goes through a pipeline.
    patch(redis, "pipeline", () => localRedis.pipeline());
    users.push({ id: USER, email: EMAIL, isActive: true, deletedAt: null });
    credentials.push({ userId: USER, password: `hash:${PASSWORD}` });

    patch(BcryptHelper, "bcryptHash", async (value: string) => `hash:${value}`);
    patch(BcryptHelper, "bcryptCompare", async (value: string, hash: string) => hash === `hash:${value}`);
    patch(BcryptHelper, "padFailedCompare", async () => undefined);
    patch(BcryptHelper, "needsRehash", () => false);
    patch(DeviceCryptoHelper, "isValidSpkiPublicKey", async (key: string) => key.startsWith("p"));
    patch(OtpHelper, "generateSecureOtp", () => {
        codesMade++;
        return lastCode();
    });
    patch(EmailHelper, "transporter", () => ({
        sendMail: async (mail: { to: string; html: string }) => {
            if (isMailDown) throw new Error("mail is down");
            if (mailWaits) await mailWaits;
            mails.push(mail);
        },
    }));
    // The delay that hides whether an account exists.
    patch(Auth, "padResponseTime", async () => undefined);
});

afterEach(() => {
    restore();
    setSystemTime();
    errors.mockRestore();
});

// ---------------------------------------------------------------- the three ways

const device = { publicKey: PUBLIC_KEY, publicKeyAlgorithm: "ECDSA_P256_SHA256" as const, deviceName: "Browser" };

interface Flow {
    name: string;
    cookie: string;
    validSeconds: number;
    start: (email?: string) => ReturnType<typeof browse>;
    resend: (changes?: object) => ReturnType<typeof browse>;
    finish: (code: string, changes?: object) => ReturnType<typeof browse>;
}

const NEW_DEVICE: Flow = {
    name: "a new device",
    cookie: OTP_CHALLENGE_TOKEN_NAME,
    validSeconds: 5 * 60,
    start: (email = EMAIL) => browse(Auth.signIn(context(), { email, password: PASSWORD } as never)),
    resend: (changes) => browse(Auth.resendOtp(context(changes))),
    finish: (otp, changes) => browse(Auth.verifyOtp(context(changes), { otp, ...device } as never)),
};
const CODE_SIGN_IN: Flow = {
    name: "sign-in without a password",
    cookie: SIGNIN_OTP_TOKEN_NAME,
    validSeconds: 5 * 60,
    start: (email = EMAIL) => browse(Auth.sendCodeSignInOTP(context(), { email })),
    resend: (changes) => browse(Auth.resendCodeSignInOTP(context(changes))),
    finish: (code, changes) => browse(Auth.signInOTP(context(changes), { code, ...device } as never)),
};
const PASSWORD_RESET: Flow = {
    name: "a password reset",
    cookie: RESET_TOKEN_NAME,
    validSeconds: 10 * 60,
    start: (email = EMAIL) => browse(Auth.sendResetPasswordOTP(context(), { email })),
    resend: (changes) => browse(Auth.resendResetPasswordOTP(context(changes))),
    finish: (code, changes) => browse(Auth.resetPassword(context(changes), { code, password: NEW_PASSWORD } as never)),
};

/** Signed in, or the new password saved. */
const isDone = (flow: Flow) =>
    flow === PASSWORD_RESET ? credentials[0]!.password === `hash:${NEW_PASSWORD}` : sessions.some(isActive);

for (const flow of [NEW_DEVICE, CODE_SIGN_IN, PASSWORD_RESET]) {
    describe(`the code of ${flow.name}`, () => {
        it("goes to the email of the account, and the right one is accepted", async () => {
            expect((await flow.start()).success).toBe(true);
            expect(mails.map((mail) => mail.to)).toEqual([EMAIL]);
            expect(mails[0]!.html).toContain(lastCode());
            expect(isDone(flow)).toBe(false);

            expect((await flow.finish(lastCode())).success).toBe(true);
            expect(isDone(flow)).toBe(true);
            expect(jar[flow.cookie]).toBeUndefined();
        });

        it("works once, also when the old cookie comes back", async () => {
            await flow.start();
            const cookie = jar[flow.cookie]!;
            const code = lastCode();
            await flow.finish(code);
            const count = sessions.length;

            jar = { [flow.cookie]: cookie };
            expect(await errorOf(flow.finish(code))).not.toBeNull();
            expect(sessions).toHaveLength(count);
        });

        it("works for one of two requests at the same moment", async () => {
            await flow.start();
            const results = await Promise.all([errorOf(flow.finish(lastCode())), errorOf(flow.finish(lastCode()))]);
            expect(results.filter((error) => error === null)).toHaveLength(1);
        });

        it("is lost after 5 wrong tries, and the right one comes too late", async () => {
            await flow.start();
            for (let i = 0; i < 5; i++) {
                expect(await errorOf(flow.finish(WRONG_CODE))).toMatchObject({ code: "UNAUTHORIZED" });
            }
            expect(await errorOf(flow.finish(lastCode()))).not.toBeNull();
            expect(isDone(flow)).toBe(false);
        });

        it("is still accepted after 4 wrong tries", async () => {
            await flow.start();
            for (let i = 0; i < 4; i++) await errorOf(flow.finish(WRONG_CODE));
            await flow.finish(lastCode());
            expect(isDone(flow)).toBe(true);
        });

        it(`is valid for ${flow.validSeconds / 60} minutes`, async () => {
            await flow.start();
            wait(flow.validSeconds + 1);
            expect(await errorOf(flow.finish(lastCode()))).not.toBeNull();
            expect(isDone(flow)).toBe(false);

            jar = {};
            await flow.start();
            wait(flow.validSeconds - 1);
            await flow.finish(lastCode());
            expect(isDone(flow)).toBe(true);
        });

        it("can be asked for again after 60 seconds, and then the old one is refused", async () => {
            await flow.start();
            const oldCode = lastCode();
            wait(59);
            expect(await errorOf(flow.resend())).toMatchObject({ code: "TOO_MANY_REQUESTS", message: expect.stringContaining("1") });
            expect(mails).toHaveLength(1);

            wait(1);
            await flow.resend();
            expect(mails).toHaveLength(2);
            expect(lastCode()).not.toBe(oldCode);
            expect(await errorOf(flow.finish(oldCode))).toMatchObject({ code: "UNAUTHORIZED" });
            await flow.finish(lastCode());
            expect(isDone(flow)).toBe(true);
        });

        it("works only in the browser that asked for it", async () => {
            await flow.start();
            const other = { deviceFingerprint: "b".repeat(64) };
            expect(await errorOf(flow.finish(lastCode(), other))).toMatchObject({ code: "UNAUTHORIZED" });
            wait(60);
            expect(await errorOf(flow.resend(other))).not.toBeNull();
            expect(mails).toHaveLength(1);

            jar = {};
            expect(await errorOf(flow.finish(lastCode()))).toMatchObject({ code: "UNAUTHORIZED" });
            expect(isDone(flow)).toBe(false);
        });

        it("is refused when the account was switched off meanwhile", async () => {
            await flow.start();
            users[0]!.isActive = false;
            expect(await errorOf(flow.finish(lastCode()))).toMatchObject({ code: "UNAUTHORIZED" });
            expect(isDone(flow)).toBe(false);
        });
    });
}

for (const flow of [CODE_SIGN_IN, PASSWORD_RESET]) {
    describe(`an email without an account: ${flow.name}`, () => {
        it("gets the same answers at every step, but no mail", async () => {
            /** Everything the person who asks can see. */
            const steps = async (email: string) => {
                jar = {};
                maxAges = {};
                const seen: unknown[] = [await flow.start(email), maxAges[flow.cookie], jar[flow.cookie]?.length];
                seen.push(await errorOf(flow.resend()));
                wait(60);
                seen.push(await flow.resend());
                for (let i = 0; i < 6; i++) seen.push(await errorOf(flow.finish(WRONG_CODE)));
                return seen;
            };
            const known = await steps(EMAIL);
            expect(mails).toHaveLength(2);
            expect(await steps(UNKNOWN_EMAIL)).toEqual(known);
            expect(mails).toHaveLength(2);
        });

        it("cannot be used, even with the right code", async () => {
            await flow.start(UNKNOWN_EMAIL);
            expect(await errorOf(flow.finish(lastCode()))).toMatchObject({ code: "UNAUTHORIZED" });
            expect(isDone(flow)).toBe(false);
        });

        it("looks like a known one when the mail cannot be sent", async () => {
            isMailDown = true;
            expect(await flow.start()).toEqual(await flow.start(UNKNOWN_EMAIL));
            expect(errors).toHaveBeenCalledTimes(1);
        });

        it("looks like a known one when the mail of a second code cannot be sent", async () => {
            const askTwice = async (email: string) => {
                jar = {};
                isMailDown = false;
                await flow.start(email);
                wait(60);
                isMailDown = true;
                const answer = await flow.resend();
                return [answer, maxAges[flow.cookie], await errorOf(flow.resend())];
            };
            expect(await askTwice(EMAIL)).toEqual(await askTwice(UNKNOWN_EMAIL));
            // The reason is only in the log.
            expect(errors).toHaveBeenCalledTimes(1);
        });

        it("is answered without waiting for the mail, also for a second code", async () => {
            // Never sent: waiting for it would never end.
            mailWaits = new Promise(() => undefined);
            expect((await flow.start()).success).toBe(true);
            wait(60);
            expect((await flow.resend()).success).toBe(true);

            // The notice of a new password is waited for.
            mailWaits = undefined;
            await flow.finish(lastCode());
            expect(isDone(flow)).toBe(true);
        });

        it("a mail that fails after the answer is only in the log", async () => {
            const { promise, reject: fail } = Promise.withResolvers<void>();
            mailWaits = promise;
            expect((await flow.start()).success).toBe(true);
            expect(errors).not.toHaveBeenCalled();

            // An error that nobody catches would stop the server, and this test.
            fail(new Error("mail timed out"));
            await new Promise((done) => setImmediate(done));
            expect(errors).toHaveBeenCalledTimes(1);
        });
    });

    it(`${flow.name}: at most 5 first codes for one email in 15 minutes`, async () => {
        for (let i = 0; i < 5; i++) await flow.start();
        expect(await errorOf(flow.start())).toMatchObject({ code: "TOO_MANY_REQUESTS" });
        expect(mails).toHaveLength(5);
        wait(15 * 60);
        await flow.start();
        expect(mails).toHaveLength(6);
    });
}

describe("after the right code", () => {
    it("the device is trusted: remembered for 30 days, or until the browser closes", async () => {
        for (const flow of [NEW_DEVICE, CODE_SIGN_IN]) {
            devices.length = 0;
            await flow.start();
            await flow.finish(lastCode());
            expect(devices).toMatchObject([{ userId: USER, publicKey: PUBLIC_KEY, isTrusted: true, revokedAt: null }]);
            expect(maxAges[AUTH_TOKEN_NAME]).toBe(30 * 24 * 60 * 60);
        }
        await CODE_SIGN_IN.start();
        await browse(Auth.signInOTP(context(), { code: lastCode(), ...device, rememberMe: false } as never));
        expect(maxAges[AUTH_TOKEN_NAME]).toBeUndefined();
        expect(jar[AUTH_TOKEN_NAME]).toBeTruthy();
    });

    it("a sign-in with a bad device key trusts nothing", async () => {
        for (const flow of [NEW_DEVICE, CODE_SIGN_IN]) {
            await flow.start();
            const input = { otp: lastCode(), code: lastCode(), ...device, publicKey: "not a key" } as never;
            const finish = flow === NEW_DEVICE ? Auth.verifyOtp(context(), input) : Auth.signInOTP(context(), input);
            expect(await errorOf(finish)).toMatchObject({ code: "BAD_REQUEST" });
        }
        expect(devices).toEqual([]);
        expect(sessions).toEqual([]);
    });

    it("a new password ends every session of the user, and of nobody else", async () => {
        const session = (userId: string, deviceId: string) => ({ userId, deviceId, revokedAt: null });
        sessions.push(session(USER, "phone"), session(USER, "laptop"), session("someone-else", "tablet"));
        jar[AUTH_TOKEN_NAME] = "old-session";
        await PASSWORD_RESET.start();
        await PASSWORD_RESET.finish(lastCode());
        expect(sessions.map(isActive)).toEqual([false, false, true]);
        expect(jar[AUTH_TOKEN_NAME]).toBeUndefined();
    });

    it("a new device cannot be verified when its mail could not be sent", async () => {
        isMailDown = true;
        expect(await errorOf(NEW_DEVICE.start())).toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
        expect(jar[OTP_CHALLENGE_TOKEN_NAME]).toBeUndefined();
    });
});

describe("what ends a session", () => {
    const open: WSContext[] = [];
    let closed: string[];

    /** A live connection of a device. */
    const connect = (userId: string, deviceId: string) => {
        const socket = { raw: undefined, close: () => void closed.push(deviceId) } as unknown as WSContext;
        registerSocket(socket, { userId, deviceId });
        open.push(socket);
    };

    beforeEach(() => {
        closed = [];
        devices.push(
            { id: "phone", userId: USER, isTrusted: true, revokedAt: null },
            { id: "laptop", userId: USER, isTrusted: true, revokedAt: null },
            { id: "tablet", userId: "someone-else", isTrusted: true, revokedAt: null }
        );
        for (const { id, userId } of [...devices]) {
            sessions.push({ userId, deviceId: id, revokedAt: null });
            connect(userId as string, id as string);
        }
    });

    afterEach(() => {
        for (const socket of open.splice(0)) unregisterSocket(socket);
    });

    it("a new sign-in ends the older session of the same device only", async () => {
        devices[0]!.publicKey = PUBLIC_KEY;
        await CODE_SIGN_IN.start();
        await CODE_SIGN_IN.finish(lastCode());
        expect(sessions.map((row) => [row.deviceId, isActive(row)])).toEqual([
            ["phone", false], ["laptop", true], ["tablet", true], ["phone", true],
        ]);
    });

    it("signing out closes the live connections of this device only", async () => {
        patch(UserAuthMiddlewareHelper, "requireAuth", async () => ({}));
        jar[AUTH_TOKEN_NAME] = "token";
        await browse(Auth.signOut(context({ deviceId: "phone" })));
        expect(closed).toEqual(["phone"]);
    });

    it("signing out without a proof closes nothing", async () => {
        patch(UserAuthMiddlewareHelper, "requireAuth", async () => {
            throw new Error("not the owner");
        });
        jar[AUTH_TOKEN_NAME] = "token";
        await browse(Auth.signOut(context({ deviceId: "phone" })));
        expect(closed).toEqual([]);
        expect(jar[AUTH_TOKEN_NAME]).toBeUndefined();
    });

    it("removing another device ends its sessions, its trust and its live connections", async () => {
        jar[AUTH_TOKEN_NAME] = "token";
        await browse(Auth.revokeDevice(context({ userId: USER, deviceId: "phone" }), { deviceId: "laptop" }));
        expect(devices.map((row) => [row.id, row.isTrusted, isActive(row)])).toEqual([
            ["phone", true, true], ["laptop", false, false], ["tablet", true, true],
        ]);
        expect(sessions.map(isActive)).toEqual([true, false, true]);
        expect(closed).toEqual(["laptop"]);
        expect(jar[AUTH_TOKEN_NAME]).toBe("token");
    });

    it("removing this device also clears its cookie", async () => {
        jar[AUTH_TOKEN_NAME] = "token";
        await browse(Auth.revokeDevice(context({ userId: USER, deviceId: "phone" }), { deviceId: "phone" }));
        expect(jar[AUTH_TOKEN_NAME]).toBeUndefined();
    });

    it("nobody can remove a device of someone else", async () => {
        const request = Auth.revokeDevice(context({ userId: USER, deviceId: "phone" }), { deviceId: "tablet" });
        expect(await errorOf(request)).toMatchObject({ code: "NOT_FOUND" });
        expect(sessions.every(isActive)).toBe(true);
        expect(closed).toEqual([]);
    });
});
