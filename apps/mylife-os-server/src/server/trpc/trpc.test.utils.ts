// Test helpers for router tests (not a test file itself; app code never imports it).
// Import it dynamically, after the test has set its env (it loads the whole app router).

import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { LOCALES, type Locale } from "@workspace/shared/locale/common";
import type { UserRoleValue } from "@workspace/shared/schema/auth";
import { AuthError } from "@/server/modules/auth/core/error/auth.error";
import { AppError } from "@/server/utils/util.errors";
import { UserAuthMiddlewareHelper } from "@/server/utils/util.authMiiddleware";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";
import { t } from "./trpc.procedures";
import { appRouter } from "./trpc.router";

export const SESSION_USER = "11111111-1111-4111-8111-111111111111";
export const SESSION_DEVICE = "44444444-4444-4444-8444-444444444444";

type Session = { deviceId?: string; role?: UserRoleValue } | null;

/**
 * A caller for the real app router. Each call gets a new Request, because the auth
 * check is cached per request. `session: null` means "not signed in".
 */
export const createCaller = (locale: Locale = "en") =>
    t.createCallerFactory(appRouter)({
        req: new Request("https://api.test/trpc"),
        getCookie: () => "session-token",
        setCookie: () => undefined,
        deleteCookie: () => undefined,
        authHeaders: { deviceId: SESSION_DEVICE, requestId: crypto.randomUUID(), timestamp: "1", signature: "s", algorithm: "" },
        canonicalRequest: { origin: "https://app.test", method: "POST", pathWithQuery: "/trpc", bodySha256: "" },
        deviceFingerprint: "fingerprint",
        userAgent: "test",
        locale,
    } as never);

/** Replaces the session check: signed in as SESSION_USER (a member, unless `role` says otherwise), or refused like an expired session. */
export const stubSession = (patch: ReturnType<typeof createPatcher>["patch"], session: Session = {}) => {
    const requireAuth = mock(async () => {
        if (!session) throw new AuthError("Session expired", "UNAUTHORIZED");
        return {
            userId: SESSION_USER,
            role: session.role ?? "USER",
            deviceId: "deviceId" in session ? session.deviceId : SESSION_DEVICE,
            sessionId: "session-1",
            deviceFingerprint: "fingerprint",
        };
    });
    patch(UserAuthMiddlewareHelper, "requireAuth", requireAuth);
    return requireAuth;
};

/**
 * Makes any network call fail. Tests run with the real .env loaded (Bun loads it), so a
 * call that slipped past the stubs would otherwise reach the real Redis or mail server.
 */
export const blockNetwork = (patch: ReturnType<typeof createPatcher>["patch"]) =>
    patch(globalThis, "fetch", async (url: unknown) => {
        throw new Error(`Network is disabled in tests (fetch ${String(url)})`);
    });

/** Calls a procedure by its path under `app`, e.g. "finance.accounts.create". */
export const callProcedure = (caller: ReturnType<typeof createCaller>, path: string, input?: unknown) => {
    const procedure = path.split(".").reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], caller.app);
    return (procedure as (input?: unknown) => Promise<unknown>)(input);
};

export type ProcedureCase = {
    /** Path under `app`, e.g. "finance.accounts.create". */
    path: string;
    /** The service class and the method the controller must call. */
    service: object;
    method: string;
    /** A valid input; leave out for procedures without input. */
    input?: Record<string, unknown>;
    /** An input the router must refuse before the service runs. */
    invalid?: unknown;
    /** What the service returns in the test. */
    result?: unknown;
    /** Success message key of a mutation (or a function of result and input); leave out when the service result is returned as is. */
    message?: string | ((result: unknown, input: Record<string, unknown>) => string);
    /** The service arguments after the actor; defaults to [input]. */
    args?: (input: Record<string, unknown>) => unknown[];
};

export type ModuleMessages = {
    /** The module's message getter, e.g. getFinanceMessage. */
    get: (locale: Locale, key: never) => string;
    /** The tag runX logs unexpected errors with, e.g. "[finance]". */
    logTag: string;
    /** Fields the module's actor has besides userId and locale (e.g. settings: request metadata for audit entries). */
    actor?: Record<string, unknown>;
    /** Who calls; a member when left out. For procedures that need a permission. */
    role?: UserRoleValue;
};

/**
 * One block of tests per procedure: auth, input validation, the actor and input the
 * service gets, the response shape in every language, and how service errors reach the client.
 */
export const describeProcedures = (title: string, cases: ProcedureCase[], messages: ModuleMessages) => {
    const { patch, restore } = createPatcher();
    beforeEach(() => blockNetwork(patch));
    afterEach(restore);

    const expectedMessage = (c: ProcedureCase, locale: Locale) => {
        const key = typeof c.message === "function" ? c.message(c.result, c.input ?? {}) : c.message;
        return key === undefined ? undefined : messages.get(locale, key as never);
    };

    describe(title, () => {
        for (const c of cases) {
            describe(c.path, () => {
                const stubService = (impl: () => unknown = async () => c.result ?? { from: c.path }) => {
                    const service = mock(impl);
                    patch(c.service, c.method, service);
                    return service;
                };

                it("refuses a caller who is not signed in", async () => {
                    stubSession(patch, null);
                    const service = stubService();

                    expect((await errorOf(callProcedure(createCaller(), c.path, c.input)))?.code).toBe("UNAUTHORIZED");
                    expect(service).not.toHaveBeenCalled();
                });

                if (c.invalid !== undefined) {
                    it("refuses an invalid input before the service runs", async () => {
                        stubSession(patch, { role: messages.role });
                        const service = stubService();

                        expect((await errorOf(callProcedure(createCaller(), c.path, c.invalid)))?.code).toBe("BAD_REQUEST");
                        expect(service).not.toHaveBeenCalled();
                    });
                }

                for (const locale of LOCALES) {
                    it(`passes the session user and "${locale}" to the service and answers in "${locale}"`, async () => {
                        stubSession(patch, { role: messages.role });
                        const result = c.result ?? { from: c.path };
                        const service = stubService(async () => result);

                        const response = await callProcedure(createCaller(locale), c.path, c.input);

                        const args = c.args ? c.args(c.input ?? {}) : c.input === undefined ? [] : [expect.objectContaining(c.input)];
                        expect(service).toHaveBeenCalledTimes(1);
                        expect(service.mock.calls[0]).toEqual([{ userId: SESSION_USER, locale, ...messages.actor }, ...args] as never);

                        const message = expectedMessage(c, locale);
                        expect(response).toEqual(message === undefined ? result : { success: true, message, data: result });
                    });
                }

                it("keeps the code and message of an expected service error", async () => {
                    stubSession(patch, { role: messages.role });
                    stubService(async () => {
                        throw new AppError("Not yours", "NOT_FOUND");
                    });

                    const error = await errorOf(callProcedure(createCaller(), c.path, c.input));

                    expect(error).toMatchObject({ code: "NOT_FOUND", message: "Not yours" });
                });

                it("hides an unexpected error behind a localized message and logs it", async () => {
                    stubSession(patch, { role: messages.role });
                    stubService(async () => {
                        throw new Error('relation "transactions" does not exist');
                    });
                    const log = mock<(...args: unknown[]) => void>(() => undefined);
                    patch(console, "error", log);

                    const error = await errorOf(callProcedure(createCaller("lo"), c.path, c.input));

                    expect(error).toMatchObject({ code: "INTERNAL_SERVER_ERROR", message: messages.get("lo", "serverError" as never) });
                    expect(log.mock.calls[0]?.[0]).toBe(messages.logTag);
                });
            });
        }
    });
};
