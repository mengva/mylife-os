import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ ActivityHistoryServices: History }, { prisma }, { getSettingsMessage }] = await Promise.all([
    import("./activity-history.services"),
    import("@/server/config/config.db"),
    import("@/server/locales/settings/locale.settings"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "lo" as const, ipAddress: null, userAgent: null };
const FROM = "2026-12-01T00:00:00.000Z";
const TO = "2026-12-31T00:00:00.000Z";
const row = {
    id: "log-1", action: "UPDATE", entity: "profile", entityId: USER, description: "Changed", changedFields: ["bio"], createdAt: new Date(FROM),
    oldData: { bio: "a" } as unknown, newData: { bio: "b" } as unknown, ipAddress: "127.0.0.1", userAgent: "test",
};

const { patch, restore } = createPatcher();
type Query = { where: Record<string, unknown>; skip?: number; take?: number; select?: object };
const findMany = mock<(query: Query) => Promise<object[]>>();
const count = mock<(query: Query) => Promise<number>>();
const findFirst = mock<(query: Query) => Promise<object | null>>();

beforeEach(() => {
    findMany.mockReset().mockResolvedValue([row]);
    count.mockReset().mockResolvedValue(21);
    findFirst.mockReset().mockResolvedValue(row);
    patch(prisma.auditLog, "findMany", findMany);
    patch(prisma.auditLog, "count", count);
    patch(prisma.auditLog, "findFirst", findFirst);
    patch(prisma, "$transaction", async (queries: Promise<unknown>[]) => Promise.all(queries));
});
afterEach(restore);

describe("the list", () => {
    it("shows one page of the user's own entries, without the saved data, address or browser", async () => {
        const page = await History.list(actor, { page: 2, limit: 10 } as never);
        expect(findMany.mock.calls[0]![0]).toMatchObject({
            where: { userId: USER }, skip: 10, take: 10, orderBy: [{ createdAt: "desc" }, { id: "desc" }], // newest first
        });
        expect(page.result).toEqual([
            { id: "log-1", action: "UPDATE", entity: "profile", entityId: USER, description: "Changed", changedFields: ["bio"], createdAt: FROM },
        ]);
        for (const field of ["oldData", "newData", "ipAddress", "userAgent"]) expect(findMany.mock.calls[0]![0].select).not.toHaveProperty(field);
    });

    it("knows the pages before and after", async () => {
        const metaOf = async (page: number) => (await History.list(actor, { page, limit: 10 } as never)).meta;
        expect(await metaOf(1)).toEqual({ currentPage: 1, pageCount: 3, totalCount: 21, previousPage: null, nextPage: 2 });
        expect(await metaOf(3)).toEqual({ currentPage: 3, pageCount: 3, totalCount: 21, previousPage: 2, nextPage: null });
        count.mockResolvedValue(0);
        expect(await metaOf(1)).toEqual({ currentPage: 1, pageCount: 1, totalCount: 0, previousPage: null, nextPage: null });
    });

    it("counts and shows by the same filters, which never replace the user", async () => {
        await History.list(actor, { page: 1, limit: 10, action: "UPDATE", entity: " Profile ", search: " bio ", from: FROM, to: TO } as never);
        const { where } = findMany.mock.calls[0]![0];
        const contains = { contains: "bio", mode: "insensitive" };
        expect(where).toEqual({
            userId: USER,
            action: "UPDATE",
            entity: { equals: "Profile", mode: "insensitive" },
            createdAt: { gte: new Date(FROM), lte: new Date(TO) },
            OR: [{ description: contains }, { entity: contains }, { entityId: contains }],
        });
        expect(count.mock.calls[0]![0].where).toEqual(where);
    });

    it("does not filter by an empty text", async () => {
        await History.list(actor, { page: 1, limit: 10, entity: " ", search: " " } as never);
        expect(findMany.mock.calls[0]![0].where).toEqual({ userId: USER });
    });
});

describe("one entry", () => {
    it("has the saved data, the address and the browser", async () => {
        expect(await History.get(actor, "log-1")).toMatchObject({ oldData: { bio: "a" }, newData: { bio: "b" }, ipAddress: "127.0.0.1", userAgent: "test" });
        expect(findFirst.mock.calls[0]![0].where).toEqual({ id: "log-1", userId: USER });
    });

    it("shows data that is not an object as none", async () => {
        findFirst.mockResolvedValue({ ...row, oldData: ["a"], newData: "text" });
        expect(await History.get(actor, "log-1")).toMatchObject({ oldData: null, newData: null });
    });

    it("of someone else is answered like a missing one", async () => {
        findFirst.mockResolvedValue(null);
        expect(await errorOf(History.get(actor, "log-1"))).toMatchObject({ code: "NOT_FOUND", message: getSettingsMessage("lo", "auditLogNotFound") });
    });
});

it("the names for the filter come only from the user's own entries", async () => {
    findMany.mockResolvedValue([{ entity: "profile" }, { entity: "user" }]);
    expect(await History.entities(actor)).toEqual(["profile", "user"]);
    expect(findMany.mock.calls[0]![0]).toMatchObject({ where: { userId: USER }, distinct: ["entity"] });
});
