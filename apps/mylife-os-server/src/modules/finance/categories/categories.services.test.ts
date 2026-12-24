import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [{ FinanceCategoriesServices: Categories }, { FinanceCategoriesRepository: Repo }, { prisma }] = await Promise.all([
    import("./categories.services"),
    import("./categories.repository"),
    import("@/server/config/config.db"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "en" as const };
const TX = { tx: true };
const at = new Date("2026-12-01T00:00:00.000Z");

const category = (extra: Record<string, unknown> = {}) => ({
    id: "c1", userId: USER, name: "Food", type: "EXPENSE", bucket: "NEEDS", icon: null, color: null, isActive: true,
    _count: { transactions: 0 }, createdAt: at, ...extra,
});

const { patch, restore } = createPatcher();

beforeEach(() => {
    patch(prisma, "$transaction", async (handler: (tx: unknown) => unknown) => handler(TX));
});
afterEach(restore);

describe("categories: create", () => {
    it("refuses a second category with the same name and type", async () => {
        const findByNameAndType = mock(async () => category());
        patch(Repo, "findByNameAndType", findByNameAndType);
        const create = mock(async () => category());
        patch(Repo, "create", create);

        expect((await errorOf(Categories.create(actor, { name: "Food", type: "EXPENSE" } as never)))?.code).toBe("CONFLICT");
        expect(findByNameAndType).toHaveBeenCalledWith(USER, "Food", "EXPENSE");
        expect(create).not.toHaveBeenCalled();
    });

    it("drops the bucket of an income category", async () => {
        patch(Repo, "findByNameAndType", async () => null);
        const create = mock(async (data: Record<string, unknown>) => category(data));
        patch(Repo, "create", create);

        await Categories.create(actor, { name: "Salary", type: "INCOME", bucket: "WANTS", icon: " " } as never);

        expect(create.mock.calls[0]?.[0]).toEqual({ userId: USER, name: "Salary", type: "INCOME", bucket: null, icon: null, color: null });
    });
});

describe("categories: update", () => {
    it("cannot change the type once transactions use the category", async () => {
        patch(Repo, "findById", async () => category({ _count: { transactions: 4 } }));
        const update = mock(async () => category());
        patch(Repo, "update", update);

        expect((await errorOf(Categories.update(actor, { categoryId: "c1", type: "INCOME" } as never)))?.code).toBe("CONFLICT");
        expect(update).not.toHaveBeenCalled();
    });

    it("turning an unused expense category into income removes its budget lines", async () => {
        patch(Repo, "findById", async () => category());
        patch(Repo, "findByNameAndType", async () => null);
        const deleteCategoryBudgets = mock(async () => undefined);
        patch(Repo, "deleteCategoryBudgets", deleteCategoryBudgets);
        const update = mock(async (_id: string, data: Record<string, unknown>) => category(data));
        patch(Repo, "update", update);

        await Categories.update(actor, { categoryId: "c1", type: "INCOME" } as never);

        expect(deleteCategoryBudgets).toHaveBeenCalledWith("c1", TX);
        expect(update.mock.calls[0]?.[1]).toMatchObject({ type: "INCOME", bucket: null });
    });

    it("checks the name against the user's other categories only when it changes", async () => {
        patch(Repo, "findById", async () => category());
        const findByNameAndType = mock(async () => category({ id: "c2" }));
        patch(Repo, "findByNameAndType", findByNameAndType);
        patch(Repo, "update", async () => category());

        expect((await errorOf(Categories.update(actor, { categoryId: "c1", name: "Rent" } as never)))?.code).toBe("CONFLICT");
        expect(findByNameAndType).toHaveBeenCalledWith(USER, "Rent", "EXPENSE", "c1");

        findByNameAndType.mockClear();
        await Categories.update(actor, { categoryId: "c1", isActive: false } as never);
        expect(findByNameAndType).not.toHaveBeenCalled();
    });
});
