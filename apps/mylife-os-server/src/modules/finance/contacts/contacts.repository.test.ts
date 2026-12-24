import { describe, expect, it, mock } from "bun:test";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const { FinanceContactsRepository: Repo } = await import("./contacts.repository");

const USER = "11111111-1111-4111-8111-111111111111";
const CONTACT = "22222222-2222-4222-8222-222222222222";

/** A db client that records the arguments of each call. */
const fakeDb = () => {
    const calls: Record<string, unknown[]> = {};
    const record = (name: string, result: unknown = null) => mock(async (args: unknown) => {
        calls[name] = [args];
        return result;
    });
    const db = {
        contact: {
            findMany: record("findMany", []), count: record("count", 0), findFirst: record("findFirst"),
            create: record("create"), update: record("update"), delete: record("delete"),
        },
        $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
    };
    return { db: db as never, calls };
};

type Where = { where: Record<string, unknown> };

describe("FinanceContactsRepository", () => {
    it("lists only the caller's active contacts by default, active first then by name", async () => {
        const { db, calls } = fakeDb();
        await Repo.findPage(USER, {}, 20, 10, db);
        expect(calls.findMany?.[0]).toMatchObject({
            where: { userId: USER, isActive: true },
            orderBy: [{ isActive: "desc" }, { name: "asc" }, { id: "asc" }],
            skip: 20,
            take: 10,
        });
        expect((calls.count?.[0] as Where).where).toEqual((calls.findMany?.[0] as Where).where);
    });

    it("also lists archived contacts when asked, and searches name, nickname, phone and email", async () => {
        const { db, calls } = fakeDb();
        await Repo.findPage(USER, { includeInactive: true, search: "  noy " }, 0, 10, db);
        const where = (calls.findMany?.[0] as Where).where;
        expect(where.isActive).toBeUndefined();
        expect(where.OR).toEqual([
            { name: { contains: "noy", mode: "insensitive" } },
            { nickname: { contains: "noy", mode: "insensitive" } },
            { phone: { contains: "noy" } },
            { email: { contains: "noy", mode: "insensitive" } },
        ]);
    });

    it("ignores a blank search", async () => {
        const { db, calls } = fakeDb();
        await Repo.findPage(USER, { search: "   " }, 0, 10, db);
        expect((calls.findMany?.[0] as Where).where.OR).toBeUndefined();
    });

    it("finds a contact only among the caller's own", async () => {
        const { db, calls } = fakeDb();
        await Repo.findById(USER, CONTACT, db);
        expect(calls.findFirst?.[0]).toMatchObject({ where: { id: CONTACT, userId: USER } });
    });

    it("compares names without case and can leave one contact out", async () => {
        const { db, calls } = fakeDb();
        await Repo.findByName(USER, "Noy", CONTACT, db);
        expect(calls.findFirst?.[0]).toMatchObject({
            where: { userId: USER, name: { equals: "Noy", mode: "insensitive" }, id: { not: CONTACT } },
        });
    });

    it("creates the contact for the caller", async () => {
        const { db, calls } = fakeDb();
        await Repo.create(USER, { name: "Noy", phone: "+8562012345678" }, db);
        expect(calls.create?.[0]).toMatchObject({ data: { userId: USER, name: "Noy", phone: "+8562012345678" } });
    });
});
