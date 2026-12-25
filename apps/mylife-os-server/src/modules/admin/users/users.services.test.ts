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
