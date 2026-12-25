import { describe, expect, it } from "bun:test";
import superjson from "superjson";
import { money } from "@/server/utils/util.testHelpers";
import { canReadSnapshot, readSnapshot, SNAPSHOT_VERSION, writeSnapshot } from "./trash.snapshot";

/** As the jsonb column returns it. */
const stored = (value: unknown) => JSON.parse(JSON.stringify(value));

describe("trash snapshot", () => {
    it("keeps decimals, BigInt file sizes, dates and null", () => {
        const snapshot = {
            debt: { principalAmount: money("10000000000000.25"), dueDate: null },
            payments: [{ amount: money("0.07"), paidAt: new Date("2026-12-01T00:00:00.000Z") }],
            attachments: [{ sizeBytes: 9_007_199_254_740_993n }],
        };
        expect(readSnapshot(stored(writeSnapshot(snapshot)), SNAPSHOT_VERSION)).toEqual(snapshot);
    });

    it("reads version 1: every finance amount becomes a decimal, file sizes stay BigInt", () => {
        const at = new Date("2026-12-01T00:00:00.000Z");
        const old = superjson.serialize({
            debt: { principalAmount: 1000n, dueDate: at },
            goal: { targetAmount: 2000n },
            account: { openingBalance: -5n },
            budgets: [{ plannedAmount: 300n }],
            transfer: { amount: 7n, toAmount: null, exchangeRate: "0.00165000" },
            contribution: { amount: -300n },
            transactions: [{ transaction: { amount: 400n, totalBillAmount: 900n }, attachments: [{ sizeBytes: 2048n }] }],
        });
        expect(readSnapshot(stored(old), 1)).toEqual({
            debt: { principalAmount: money(1000), dueDate: at },
            goal: { targetAmount: money(2000) },
            account: { openingBalance: money(-5) },
            budgets: [{ plannedAmount: money(300) }],
            transfer: { amount: money(7), toAmount: null, exchangeRate: "0.00165000" },
            contribution: { amount: money(-300) },
            transactions: [{ transaction: { amount: money(400), totalBillAmount: money(900) }, attachments: [{ sizeBytes: 2048n }] }],
        });
    });

    it("reads versions 1 and 2 only", () => {
        expect([0, 1, 2, 3].map(canReadSnapshot)).toEqual([false, true, true, false]);
    });

    it("does not change the serializer of the API", () => {
        writeSnapshot({ amount: money(1) });
        expect(JSON.stringify(superjson.serialize({ amount: money(1) }).meta ?? {})).not.toContain("decimal");
    });
});
