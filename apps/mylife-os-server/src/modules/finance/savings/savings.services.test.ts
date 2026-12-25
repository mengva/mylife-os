import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf, money } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [{ FinanceSavingsServices: Savings }, { FinanceSavingsRepository: Repo }, { TrashServices }, { prisma }] = await Promise.all([
    import("./savings.services"),
    import("./savings.repository"),
    import("@/server/modules/settings/trash/trash.services"),
    import("@/server/config/config.db"),
]);

const { getFinanceSavingsValidation } = await import("@workspace/shared/schema/finance");

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "en" as const };
const TX = { tx: true };
const at = new Date("2026-12-01T00:00:00.000Z");

const goal = (extra: Record<string, unknown> = {}) => ({
    id: "g1", userId: USER, title: "Laptop", description: null, currencyCode: "LAK", _count: { contributions: 0 }, targetAmount: money(1000), targetDate: null,
    isCompleted: false, createdAt: at, ...extra,
});

const { patch, restore } = createPatcher();

beforeEach(() => {
    patch(prisma, "$transaction", async (handler: (tx: unknown) => unknown) => handler(TX));
});
afterEach(restore);

describe("savings: contributions", () => {
    it("marks the goal completed once the target is reached", async () => {
        patch(Repo, "findGoal", async () => goal());
        patch(Repo, "sumForGoal", async () => money(1000)); // after this contribution
        const createContribution = mock(async (data: Record<string, unknown>) => ({ id: "s1", ...data }));
        patch(Repo, "createContribution", createContribution);
        const updateGoal = mock(async () => goal());
        patch(Repo, "updateGoal", updateGoal);

        const dto = await Savings.addContribution(actor, { savingsGoalId: "g1", amount: 300, contributedAt: "2026-12-10" } as never);

        expect(createContribution).toHaveBeenCalledWith(
            { savingsGoalId: "g1", amount: money(300), note: null, contributedAt: new Date("2026-12-10T12:00:00.000Z") },
            TX
        );
        expect(updateGoal).toHaveBeenCalledWith("g1", { isCompleted: true }, TX);
        expect(dto).toMatchObject({ id: "s1", amount: 300, contributedAt: "2026-12-10" });
    });

    it("refuses a withdrawal larger than what is saved", async () => {
        patch(Repo, "findGoal", async () => goal());
        patch(Repo, "sumForGoal", async () => money(200));
        const createContribution = mock(async () => ({}));
        patch(Repo, "createContribution", createContribution);

        const error = await errorOf(Savings.addContribution(actor, { savingsGoalId: "g1", amount: -250, contributedAt: "2026-12-10" } as never));

        expect(error?.code).toBe("BAD_REQUEST");
        expect(error?.message).toBe("You cannot withdraw more than the amount saved.");
        expect(createContribution).not.toHaveBeenCalled();
    });

    it("allows withdrawing exactly what is saved and re-opens the goal", async () => {
        patch(Repo, "findGoal", async () => goal({ isCompleted: true }));
        const sums = [money(200), money(0)]; // before the withdrawal, then after it
        patch(Repo, "sumForGoal", async () => sums.shift());
        patch(Repo, "createContribution", async (data: Record<string, unknown>) => ({ id: "s2", ...data }));
        const updateGoal = mock(async () => goal());
        patch(Repo, "updateGoal", updateGoal);

        await Savings.addContribution(actor, { savingsGoalId: "g1", amount: -200, contributedAt: "2026-12-10" } as never);

        expect(updateGoal).toHaveBeenCalledWith("g1", { isCompleted: false }, TX);
    });

    it("is NOT_FOUND for a goal of another user", async () => {
        const findGoal = mock(async () => null);
        patch(Repo, "findGoal", findGoal);

        expect((await errorOf(Savings.addContribution(actor, { savingsGoalId: "g9", amount: 10, contributedAt: "2026-12-10" } as never)))?.code).toBe("NOT_FOUND");
        expect(findGoal).toHaveBeenCalledWith(USER, "g9", TX);
    });

    it("moves a contribution to the trash and updates the goal", async () => {
        patch(Repo, "findContribution", async () => ({ id: "s1", savingsGoalId: "g1" }));
        patch(Repo, "findGoal", async () => goal({ isCompleted: true }));
        const trash = mock(async () => "trash-1");
        patch(TrashServices, "moveToTrash", trash);
        patch(Repo, "sumForGoal", async () => money(400));
        const updateGoal = mock(async () => goal());
        patch(Repo, "updateGoal", updateGoal);

        expect(await Savings.removeContribution(actor, { savingsContributionId: "s1" })).toEqual({ id: "s1", trashItemId: "trash-1" });
        expect(trash).toHaveBeenCalledWith(TX, USER, "savingsContribution", "s1");
        expect(updateGoal).toHaveBeenCalledWith("g1", { isCompleted: false }, TX);
    });
});

describe("savings: currency", () => {
    const updateWith = async (current: Record<string, unknown>, input: Record<string, unknown>, locale: "en" | "lo" = "en") => {
        patch(Repo, "findGoal", async () => goal(current));
        patch(Repo, "sumForGoal", async () => money(0));
        const updateGoal = mock(async (_id: string, data: Record<string, unknown>) => goal({ ...current, ...data }));
        patch(Repo, "updateGoal", updateGoal);
        const error = await errorOf(Savings.update({ ...actor, locale }, { savingsGoalId: "g1", ...input }));
        return { error, saved: updateGoal.mock.calls[0]?.[1] };
    };

    it("saves the currency of a new goal, kip when none is sent", async () => {
        const createGoal = mock(async (data: Record<string, unknown>) => goal(data));
        patch(Repo, "createGoal", createGoal);
        expect(await Savings.create(actor, { title: "Trip", currencyCode: "USD", targetAmount: 500.5 })).toMatchObject({ currencyCode: "USD", targetAmount: 500.5 });
        expect(await Savings.create(actor, { title: "Trip", targetAmount: 500 })).toMatchObject({ currencyCode: "LAK" });
        expect((await errorOf(Savings.create(actor, { title: "Trip", targetAmount: 500.5 })))?.message).toBe("Amounts in LAK cannot have decimals");
        expect(createGoal).toHaveBeenCalledTimes(2);
    });

    it("cannot change the currency of a goal that has contributions", async () => {
        const used = { _count: { contributions: 2 } };
        const { error, saved } = await updateWith(used, { currencyCode: "USD" });
        expect(error).toMatchObject({ code: "CONFLICT", message: expect.stringContaining("already has contributions") });
        expect(saved).toBeUndefined();
        expect((await updateWith(used, { currencyCode: "USD" }, "lo")).error?.message).toContain("ມີລາຍການເງິນອອມແລ້ວ");
        expect((await updateWith(used, { currencyCode: "LAK", title: "New" })).error).toBeNull();
        expect((await updateWith({}, { currencyCode: "USD" })).saved).toMatchObject({ currencyCode: "USD" });
        expect((await updateWith({}, { currencyCode: "EUR" })).error?.message).toBe("Choose one of these currencies: LAK, THB, USD");
    });

    it("takes cents in a dollar goal, not in a kip goal", async () => {
        patch(Repo, "sumForGoal", async () => money("10.5"));
        const createContribution = mock(async (data: Record<string, unknown>) => ({ id: "s1", ...data }));
        patch(Repo, "createContribution", createContribution);
        patch(Repo, "updateGoal", async () => goal());
        const add = (currencyCode: string) => {
            patch(Repo, "findGoal", async () => goal({ currencyCode }));
            return Savings.addContribution(actor, { savingsGoalId: "g1", amount: 10.5, contributedAt: "2026-12-10" });
        };
        expect((await errorOf(add("LAK")))?.message).toBe("Amounts in LAK cannot have decimals");
        expect(createContribution).not.toHaveBeenCalled();
        expect(await add("USD")).toMatchObject({ amount: 10.5 });
    });

    it("totals each currency on its own", async () => {
        patch(Repo, "findGoals", async () => [goal({ id: "u", currencyCode: "USD", targetAmount: money(100) }), goal({ id: "l" })]);
        patch(Repo, "sumByGoal", async () => [
            { savingsGoalId: "u", _sum: { amount: money("20.5") } },
            { savingsGoalId: "l", _sum: { amount: money(300) } },
        ]);
        expect((await Savings.list(actor, {})).totals).toEqual([
            { currencyCode: "LAK", saved: 300, target: 1000 },
            { currencyCode: "USD", saved: 20.5, target: 100 },
        ]);
    });

    it("shared schema: an offered currency with the cents it has", () => {
        const issue = (input: Record<string, unknown>, locale: "en" | "lo" = "en") => {
            const result = getFinanceSavingsValidation(locale).zodValidationCreateSavingsGoal.safeParse({ title: "Trip", targetAmount: 100, ...input });
            return result.success ? null : [result.error.issues[0]?.path[0], result.error.issues[0]?.message];
        };
        expect(issue({})).toBeNull();
        expect(issue({ currencyCode: "USD", targetAmount: 10.55 })).toBeNull();
        expect(issue({ targetAmount: 10.5 }, "lo")).toEqual(["targetAmount", "ຈຳນວນເງິນ LAK ໃສ່ເລກທົດສະນິຍົມບໍ່ໄດ້"]);
        expect(issue({ currencyCode: "EUR" })?.[0]).toBe("currencyCode");
    });
});

describe("savings: list", () => {
    it("caps progress at 0-100% and totals every goal", async () => {
        patch(Repo, "findGoals", async () => [
            goal({ id: "over" }),
            goal({ id: "withdrawn" }),
            goal({ id: "no-target", targetAmount: money(0), isCompleted: true }),
        ]);
        patch(Repo, "sumByGoal", async () => [
            { savingsGoalId: "over", _sum: { amount: money(1500) } },
            { savingsGoalId: "withdrawn", _sum: { amount: money(-100) } },
        ]);

        const result = await Savings.list(actor, {} as never);

        expect(result.goals.map((g) => [g.id, g.progress])).toEqual([["over", 100], ["withdrawn", 0], ["no-target", 0]]);
        expect(result.totals).toEqual([{ currencyCode: "LAK", saved: 1400, target: 2000 }]);
        expect(result.completedCount).toBe(1);
    });
});
