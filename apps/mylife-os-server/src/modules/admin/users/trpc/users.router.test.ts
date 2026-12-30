import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { LOCALES } from "@workspace/shared/locale/common";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ blockNetwork, callProcedure, createCaller, describeProcedures, stubSession }, { getAdminMessage }, { AdminUsersServices: Users }, { getAdminUsersValidation }] =
    await Promise.all([
        import("@/server/server/trpc/trpc.test.utils"),
        import("@/server/locales/admin/locale.admin"),
        import("../users.services"),
        import("@workspace/shared/schema/admin"),
    ]);

const TARGET = "22222222-2222-4222-8222-222222222222";
const P = "admin.users";
const PERSON = {
    firstName: "Noy", lastName: "Tester", email: "noy@example.test", phone: "+8562055551234", role: "USER",
    password: "a-good-password", confirmPassword: "a-good-password",
};

const PROCEDURES = [
    { path: `${P}.create`, service: Users, method: "create", message: "userCreated", input: PERSON, invalid: { ...PERSON, role: "SUPER_ADMIN" } },
    // The message depends on the input: switched on or off.
    { path: `${P}.setStatus`, service: Users, method: "setStatus", message: "userActivated", input: { userId: TARGET, isActive: true }, invalid: { userId: TARGET } },
    { path: `${P}.setStatus`, service: Users, method: "setStatus", message: "userDeactivated", input: { userId: TARGET, isActive: false }, invalid: { userId: "x", isActive: false } },
    { path: `${P}.setRole`, service: Users, method: "setRole", message: "userRoleUpdated", input: { userId: TARGET, role: "ADMIN" }, invalid: { userId: TARGET, role: "SUPER_ADMIN" } },
    { path: `${P}.revokeSessions`, service: Users, method: "revokeSessions", message: "userSessionsRevoked", input: { userId: TARGET }, invalid: { userId: "x" }, args: (input: Record<string, unknown>) => [input.userId] },
];

describeProcedures("admin users router", PROCEDURES, {
    get: getAdminMessage as never,
    logTag: "[admin]",
    role: "SUPER_ADMIN",
    actor: { role: "SUPER_ADMIN", ipAddress: null, userAgent: "test" },
});

const { patch, restore } = createPatcher();
beforeEach(() => blockNetwork(patch));
afterEach(restore);

describe("who may call it", () => {
    const CALLS = [{ path: `${P}.list`, method: "list", input: { page: 1, limit: 10 } }, ...PROCEDURES];
    const ALLOWED = { USER: [], ADMIN: ["list", "create", "setStatus", "revokeSessions"], SUPER_ADMIN: ["list", "create", "setStatus", "setRole", "revokeSessions"] } as const;

    for (const role of ["USER", "ADMIN", "SUPER_ADMIN"] as const) {
        it(`${role}: ${ALLOWED[role].join(", ") || "nothing"}`, async () => {
            stubSession(patch, { role });
            for (const { path, method, input } of CALLS) {
                const service = mock(async () => ({}));
                patch(Users, method, service);
                const isAllowed = (ALLOWED[role] as readonly string[]).includes(method);
                expect((await errorOf(callProcedure(createCaller(), path, input)))?.code).toBe(isAllowed ? undefined : "FORBIDDEN");
                expect(service).toHaveBeenCalledTimes(isAllowed ? 1 : 0);
            }
        });
    }
});

describe(`${P}.list`, () => {
    it("gives the filters to the service and its page back", async () => {
        stubSession(patch, { role: "ADMIN" });
        const page = { meta: {}, result: [] };
        const list = mock(async () => page);
        patch(Users, "list", list);
        const input = { page: 2, limit: 10, search: "noy", role: "USER", status: "ACTIVE" };
        const parsed = getAdminUsersValidation("en").zodValidationListAdminUsers.safeParse(input);
        expect(parsed.error?.issues).toBeUndefined();
        expect(await callProcedure(createCaller(), `${P}.list`, input)).toBe(page);
        expect(list.mock.calls).toEqual([[parsed.data]] as never);
    });

    it("refuses a caller who is not signed in", async () => {
        stubSession(patch, null);
        expect((await errorOf(callProcedure(createCaller(), `${P}.list`, { page: 1, limit: 10 })))?.code).toBe("UNAUTHORIZED");
    });
});

it("explains a wrong input in the language of the user", async () => {
    stubSession(patch, { role: "SUPER_ADMIN" });
    const messages = await Promise.all(
        LOCALES.map(async (locale) => {
            const expected = getAdminUsersValidation(locale).zodValidationAdminUserById.safeParse({ userId: "x" }).error?.issues[0]?.message;
            const error = await errorOf(callProcedure(createCaller(locale), `${P}.revokeSessions`, { userId: "x" }));
            expect(error).toMatchObject({ code: "BAD_REQUEST", message: expected });
            return error?.message;
        })
    );
    expect(new Set(messages).size).toBe(LOCALES.length);
});
