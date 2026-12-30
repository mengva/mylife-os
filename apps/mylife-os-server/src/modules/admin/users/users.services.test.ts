import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf, fakeSockets } from "@/server/utils/util.testHelpers";
import { countUserSockets } from "@/server/utils/util.wsRegistry";

// Loads the shared settings before the shared schemas read process.env (same as server.ts).
await import("@/server/config/config.env");

const [{ AdminUsersServices: Services }, { AdminUsersRepository: Repo }, { prisma }, { ActivityHistoryRepository }] = await Promise.all([
    import("./users.services"),
    import("./users.repository"),
    import("@/server/config/config.db"),
    import("@/server/modules/settings/activity-history/activity-history.repository"),
]);
const { BcryptHelper } = await import("@/server/utils/util.bcrypt");
const { getAdminMessage } = await import("@/server/locales/admin/locale.admin");

const ADMIN = "11111111-1111-4111-8111-111111111111";
const TARGET = "22222222-2222-4222-8222-222222222222";
const actor = { userId: ADMIN, role: "ADMIN" as const, locale: "en" as const, ipAddress: null, userAgent: null };
const target = { id: TARGET, email: "user@example.test", role: "USER", isActive: true };

const { patch, restore } = createPatcher();
const sockets = fakeSockets();
/** Open connections of the target at the moment the database transaction ends. */
let openAtCommit: number;

beforeEach(() => {
    openAtCommit = -1;
    patch(prisma, "$transaction", async (run: (db: unknown) => Promise<unknown>) => {
        const result = await run({});
        openAtCommit = countUserSockets(TARGET);
        return result;
    });
    patch(Repo, "findTarget", async () => target);
    patch(Repo, "updateStatus", async (_id: string, isActive: boolean) => ({ ...target, isActive }));
    patch(Repo, "revokeSessions", mock(async () => 2));
    patch(ActivityHistoryRepository, "create", async () => undefined);
    sockets.connect(TARGET);
    sockets.connect(TARGET);
    sockets.connect(ADMIN);
});

afterEach(() => {
    restore();
    sockets.close();
});

const deactivate = () => Services.setStatus(actor, { userId: TARGET, isActive: false });
const revoke = () => Services.revokeSessions(actor, TARGET);

describe("live connections when an admin ends a user's sessions", () => {
    it("closes them after deactivating, once the change is saved", async () => {
        expect(await deactivate()).toMatchObject({ isActive: false });
        expect(openAtCommit).toBe(2);
        expect(countUserSockets(TARGET)).toBe(0);
        expect(countUserSockets(ADMIN)).toBe(1);
    });

    it("closes them after revoking the sessions, once the change is saved", async () => {
        expect(await revoke()).toEqual({ revokedCount: 2 });
        expect(openAtCommit).toBe(2);
        expect(countUserSockets(TARGET)).toBe(0);
        expect(countUserSockets(ADMIN)).toBe(1);
    });

    it("keeps them open when the change was not saved", async () => {
        patch(prisma, "$transaction", async () => { throw new Error("database is down"); });
        expect(await errorOf(deactivate())).not.toBeNull();
        expect(await errorOf(revoke())).not.toBeNull();
        expect(countUserSockets(TARGET)).toBe(2);
    });

    it("keeps them open when a user is activated", async () => {
        patch(Repo, "findTarget", async () => ({ ...target, isActive: false }));
        await Services.setStatus(actor, { userId: TARGET, isActive: true });
        expect(countUserSockets(TARGET)).toBe(2);
    });

    it("refuses an admin who acts on another admin or on a missing user, and closes nothing", async () => {
        patch(Repo, "findTarget", async () => ({ ...target, role: "ADMIN" }));
        expect(await errorOf(deactivate())).toMatchObject({ code: "FORBIDDEN" });
        expect(await errorOf(revoke())).toMatchObject({ code: "FORBIDDEN" });
        patch(Repo, "findTarget", async () => null);
        expect(await errorOf(revoke())).toMatchObject({ code: "NOT_FOUND" });
        expect(countUserSockets(TARGET)).toBe(2);
    });
});

/** Catches the entries of the activity history. */
const catchAudit = () => {
    const audit = mock<(entry: Record<string, unknown>) => Promise<undefined>>(async () => undefined);
    patch(ActivityHistoryRepository, "create", audit);
    return audit;
};

describe("creating an account", () => {
    const PASSWORD = "a-good-password";
    const input = {
        firstName: " Noy ", lastName: "Tester", email: " Noy@Example.test ", phone: "+8562055551234", role: "USER" as const,
        password: PASSWORD, confirmPassword: PASSWORD,
    };
    const profile = { firstName: "Noy", lastName: "Tester", email: "noy@example.test", phone: input.phone, role: "USER" };
    const save = mock<(query: { data: Record<string, unknown> }) => Promise<{ id: string }>>();
    let saved: Record<string, unknown>[];

    beforeEach(() => {
        saved = [];
        save.mockReset().mockResolvedValue({ id: "new-user" });
        patch(prisma.user, "findMany", async () => saved);
        patch(prisma.user, "create", save);
        patch(prisma, "$transaction", async (run: (db: unknown) => unknown) => run(prisma));
    });

    it("saves the tidied fields and only a hash of the password, and never answers with it", async () => {
        const audit = catchAudit();
        const answer = await Services.create(actor, input as never);
        expect(answer).toEqual({ id: "new-user", ...profile, isActive: true } as never);

        const { userCredentials, ...fields } = save.mock.calls[0]![0].data;
        expect(fields).toEqual(profile);
        const hash = (userCredentials as { create: { password: string } }).create.password;
        expect(await BcryptHelper.bcryptCompare(PASSWORD, hash)).toBeTruthy();

        expect(audit.mock.calls[0]![0]).toMatchObject({ userId: ADMIN, action: "CREATE", entity: "user", entityId: "new-user", newData: profile });
        for (const value of [answer, audit.mock.calls[0]![0]]) {
            expect(JSON.stringify(value)).not.toContain(PASSWORD);
            expect(JSON.stringify(value)).not.toContain(hash);
        }
    });

    it("refuses an admin who creates another admin", async () => {
        expect(await errorOf(Services.create(actor, { ...input, role: "ADMIN" } as never))).toMatchObject({
            code: "FORBIDDEN", message: getAdminMessage("en", "cannotAssignRole"),
        });
        expect(save).not.toHaveBeenCalled();
    });

    it("refuses an email (in any case) or a phone number that is used", async () => {
        saved = [{ email: "NOY@example.test", phone: "+8562000000000" }];
        expect(await errorOf(Services.create(actor, input as never))).toMatchObject({ code: "CONFLICT", message: getAdminMessage("en", "emailTaken") });
        saved = [{ email: "other@example.test", phone: input.phone }];
        expect(await errorOf(Services.create(actor, input as never))).toMatchObject({ code: "CONFLICT", message: getAdminMessage("en", "phoneTaken") });
        expect(save).not.toHaveBeenCalled();
    });

    it("gives the same answer when another request was faster, and does not hide other errors", async () => {
        for (const [field, key] of [["email", "emailTaken"], ["phone", "phoneTaken"]] as const) {
            save.mockRejectedValueOnce(Object.assign(new Error("unique"), { code: "P2002", meta: { target: [field] } }));
            expect(await errorOf(Services.create(actor, input as never))).toMatchObject({ code: "CONFLICT", message: getAdminMessage("en", key) });
        }
        save.mockRejectedValueOnce(new Error("database is down"));
        expect((await errorOf(Services.create(actor, input as never)))?.message).toBe("database is down");
    });
});

describe("changing a role", () => {
    const superAdmin = { ...actor, role: "SUPER_ADMIN" as const };
    const updateRole = mock<(id: string, role: string) => Promise<object>>();

    beforeEach(() => {
        updateRole.mockReset().mockImplementation(async (_id, role) => ({ ...target, role }));
        patch(Repo, "updateRole", updateRole);
    });

    it("saves the new role and writes the old and the new one in the history", async () => {
        const audit = catchAudit();
        expect(await Services.setRole(superAdmin, { userId: TARGET, role: "ADMIN" })).toMatchObject({ role: "ADMIN" });
        expect(audit.mock.calls.map(([entry]) => entry)).toMatchObject([
            { userId: ADMIN, entityId: TARGET, oldData: { role: "USER" }, newData: { role: "ADMIN" } },
        ]);
    });

    it("saves nothing when the user has the role already", async () => {
        const audit = catchAudit();
        expect(await Services.setRole(superAdmin, { userId: TARGET, role: "USER" })).toMatchObject({ role: "USER" });
        expect(updateRole).not.toHaveBeenCalled();
        expect(audit).not.toHaveBeenCalled();
    });

    it("refuses an admin, one's own account and a missing user", async () => {
        const codeOf = async (who: typeof actor | typeof superAdmin) => (await errorOf(Services.setRole(who, { userId: TARGET, role: "ADMIN" })))?.code;
        expect(await codeOf(actor)).toBe("FORBIDDEN");
        expect(await codeOf({ ...superAdmin, userId: TARGET })).toBe("BAD_REQUEST");
        patch(Repo, "findTarget", async () => null);
        expect(await codeOf(superAdmin)).toBe("NOT_FOUND");
        expect(updateRole).not.toHaveBeenCalled();
    });
});

describe("the history of status and sessions", () => {
    it("is written once per real change", async () => {
        const audit = catchAudit();
        await Services.setStatus(actor, { userId: TARGET, isActive: true }); // already active
        expect(audit).not.toHaveBeenCalled();
        await deactivate();
        expect(audit.mock.calls.at(-1)![0]).toMatchObject({ entityId: TARGET, oldData: { isActive: true }, newData: { isActive: false } });
        await revoke();
        expect(audit.mock.calls.at(-1)![0]).toMatchObject({ entityId: TARGET, oldData: { activeSessions: 2 } });
        patch(Repo, "revokeSessions", async () => 0);
        await revoke();
        expect(audit).toHaveBeenCalledTimes(2);
    });
});

describe("the list", () => {
    const at = new Date("2026-12-01T00:00:00.000Z");
    const person = { id: TARGET, email: "user@example.test", phone: "+8562055551234", firstName: "Noy", lastName: "Tester", role: "USER", isActive: true, createdAt: at };
    const findMany = mock<(query: { where: Record<string, unknown>; skip: number; select: object }) => Promise<object[]>>();
    const count = mock<(query: { where: object }) => Promise<number>>();

    beforeEach(() => {
        findMany.mockReset().mockResolvedValue([
            { ...person, userSessions: [{ lastUsedAt: at }], _count: { userSessions: 3 } },
            { ...person, id: ADMIN, userSessions: [], _count: { userSessions: 0 } },
        ]);
        count.mockReset().mockResolvedValue(12);
        patch(prisma.user, "findMany", findMany);
        patch(prisma.user, "count", count);
        patch(prisma, "$transaction", async (queries: Promise<unknown>[]) => Promise.all(queries));
    });

    it("shows one page, with the last visit and the open sessions of each person", async () => {
        const page = await Services.list({ page: 2, limit: 10 } as never);
        expect(page.meta).toEqual({ currentPage: 2, pageCount: 2, totalCount: 12, previousPage: 1, nextPage: null });
        const iso = at.toISOString();
        expect(page.result).toEqual([
            { ...person, createdAt: iso, lastActiveAt: iso, activeSessionCount: 3 },
            { ...person, id: ADMIN, createdAt: iso, lastActiveAt: null, activeSessionCount: 0 },
        ] as never);
        expect(findMany.mock.calls[0]![0]).toMatchObject({ where: { deletedAt: null }, skip: 10, take: 10 });
        expect(findMany.mock.calls[0]![0].select).not.toHaveProperty("userCredentials");
    });

    it("counts and shows by the same filters, and never shows a deleted account", async () => {
        await Services.list({ page: 1, limit: 10, role: "USER", status: "INACTIVE", search: " noy " } as never);
        const { where } = findMany.mock.calls[0]![0];
        const contains = { contains: "noy", mode: "insensitive" };
        expect(where).toEqual({
            deletedAt: null, role: "USER", isActive: false,
            OR: [{ email: contains }, { phone: { contains: "noy" } }, { firstName: contains }, { lastName: contains }],
        });
        expect(count.mock.calls[0]![0].where).toEqual(where);
    });
});
