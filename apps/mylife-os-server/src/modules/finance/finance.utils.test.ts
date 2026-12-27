import { describe, expect, it } from "bun:test";
import { money } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const {
    dateOnlyToDate,
    dateOnlyToTimestamp,
    emptyToNull,
    monthRange,
    optionalDateOnly,
    requireCurrencyAmounts,
    requireOtherAmount,
    roundToCurrency,
    statusAfterPayments,
    sumAmounts,
    toCategoryColorToken,
    toDateOnly,
    toDecimalAmount,
    toNumberAmount,
    totalsByCurrency,
} = await import("./finance.utils");

describe("finance amounts", () => {
    it("stores and reads back an amount with cents exactly", () => {
        for (const value of [1500, 10.5, 0.07, -20.55, 10_000_000_000_000, 9_999_999_999_999.99]) {
            expect(toDecimalAmount(value).toFixed(2)).toBe(value.toFixed(2));
            expect(toNumberAmount(toDecimalAmount(value))).toBe(value);
        }
    });

    it("adds amounts without floating-point noise", () => {
        expect(0.1 + 0.2).not.toBe(0.3);
        expect(sumAmounts([0.1, 0.2])).toBe(0.3);
        expect(sumAmounts([100.1, -100, -0.1])).toBe(0);
        expect(sumAmounts([])).toBe(0);
    });

    it("refuses cents in kip only, in the user's language, and skips amounts that were not sent", () => {
        const check = (locale: "en" | "lo", currency: string, amounts: (number | null | undefined)[]) => () =>
            requireCurrencyAmounts({ userId: "u", locale }, currency, amounts);
        expect(check("en", "LAK", [100, 10.5])).toThrow("Amounts in LAK cannot have decimals");
        expect(check("lo", "LAK", [10.5])).toThrow("ຈຳນວນເງິນ LAK ໃສ່ເລກທົດສະນິຍົມບໍ່ໄດ້");
        expect(check("en", "LAK", [100, null, undefined])).not.toThrow();
        expect(check("en", "USD", [10.5])).not.toThrow();
        expect(check("en", "THB", [10.55])).not.toThrow();
    });

    it("rounds a calculated amount to the decimals of its currency", () => {
        expect(roundToCurrency(333.335, "LAK")).toBe(333);
        expect(roundToCurrency(10.126, "USD")).toBe(10.13);
        expect(Object.is(roundToCurrency(-0.2, "LAK"), 0)).toBe(true);
    });

    it("needs the second amount only between two currencies", () => {
        const other = (from: string, amount: number, to: string, toAmount?: number) =>
            requireOtherAmount({ userId: "u", locale: "en" }, { currencyCode: from, amount }, { currencyCode: to, amount: toAmount }, "second amount please");
        expect(other("USD", 1.5, "USD")).toBeNull();
        expect(other("USD", 1.5, "USD", 1.5)).toBeNull();
        expect(other("USD", 1.5, "LAK", 32_000)).toBe(32_000);
        expect(() => other("USD", 1.5, "LAK")).toThrow("second amount please");
        expect(() => other("USD", 1.5, "USD", 2)).toThrow("must be the same");
    });

    it("groups totals by currency: the offered ones first, then the others by code", () => {
        const rows = ["VND", "USD", "EUR", "LAK", "USD"].map((currencyCode) => ({ currencyCode }));
        expect(totalsByCurrency(rows, (same) => ({ count: same.length }))).toEqual([
            { currencyCode: "LAK", count: 1 }, { currencyCode: "USD", count: 2 }, { currencyCode: "EUR", count: 1 }, { currencyCode: "VND", count: 1 },
        ]);
        expect(totalsByCurrency([], () => ({}))).toEqual([]);
    });

    it("reads a missing sum as 0", () => {
        expect(toNumberAmount(null)).toBe(0);
        expect(toNumberAmount(undefined)).toBe(0);
        expect(toNumberAmount(money(2500))).toBe(2500);
    });
});

describe("finance dates", () => {
    it("keeps the calendar day of a timestamp in Laos (UTC+7) and in UTC-11", () => {
        const at = dateOnlyToTimestamp("2026-12-31");
        expect(at.toISOString()).toBe("2026-12-31T12:00:00.000Z");
        // UTC+7 and UTC-11 still see the 31st
        expect(new Date(at.getTime() + 7 * 3600_000).getUTCDate()).toBe(31);
        expect(new Date(at.getTime() - 11 * 3600_000).getUTCDate()).toBe(31);
    });

    it("tells an unsent optional date from a cleared one", () => {
        expect(optionalDateOnly(undefined)).toBeUndefined();
        expect(optionalDateOnly(null)).toBeNull();
        expect(optionalDateOnly("")).toBeNull();
        expect(optionalDateOnly("2026-03-05")).toEqual(dateOnlyToDate("2026-03-05"));
    });

    it("formats dates as YYYY-MM-DD in UTC", () => {
        expect(toDateOnly(new Date("2026-07-09T23:59:00.000Z"))).toBe("2026-07-09");
        expect(toDateOnly(null)).toBeNull();
    });

    it("gives a [start, end) month range, rolling December into January", () => {
        const dec = monthRange(2026, 12);
        expect(dec.start.toISOString()).toBe("2026-12-01T00:00:00.000Z");
        expect(dec.end.toISOString()).toBe("2027-01-01T00:00:00.000Z");
        const feb = monthRange(2028, 2);
        expect(feb.end.toISOString()).toBe("2028-03-01T00:00:00.000Z");
    });
});

describe("finance text and colors", () => {
    it("turns blank text into null but keeps an unsent field undefined", () => {
        expect(emptyToNull(undefined)).toBeUndefined();
        expect(emptyToNull(null)).toBeNull();
        expect(emptyToNull("   ")).toBeNull();
        expect(emptyToNull("  lunch ")).toBe("lunch");
    });

    it("only sends known color tokens to the client", () => {
        expect(toCategoryColorToken("#ff0000")).toBeNull();
        expect(toCategoryColorToken(null)).toBeNull();
        expect(toCategoryColorToken("needs")).toBe("needs");
    });
});

describe("statusAfterPayments", () => {
    it("follows the remaining amount between ACTIVE and PAID", () => {
        expect(statusAfterPayments("ACTIVE", money(1000), money(999))).toBe("ACTIVE");
        expect(statusAfterPayments("ACTIVE", money(1000), money(1000))).toBe("PAID");
        expect(statusAfterPayments("PAID", money(1000), money(400))).toBe("ACTIVE");
    });

    it("never leaves CANCELLED (only the user sets it)", () => {
        expect(statusAfterPayments("CANCELLED", money(1000), money(1000))).toBe("CANCELLED");
        expect(statusAfterPayments("CANCELLED", money(1000), money(0))).toBe("CANCELLED");
    });
});
