import { describe, expect, it } from "bun:test";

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
    statusAfterPayments,
    toBigIntAmount,
    toCategoryColorToken,
    toDateOnly,
    toNumberAmount,
} = await import("./finance.utils");

describe("finance amounts", () => {
    it("stores whole numbers as BigInt and drops any fraction", () => {
        expect(toBigIntAmount(1500)).toBe(1500n);
        expect(toBigIntAmount(99.9)).toBe(99n);
        expect(toBigIntAmount(-20.5)).toBe(-20n);
    });

    it("reads a missing sum as 0", () => {
        expect(toNumberAmount(null)).toBe(0);
        expect(toNumberAmount(undefined)).toBe(0);
        expect(toNumberAmount(2500n)).toBe(2500);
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
        expect(statusAfterPayments("ACTIVE", 1000n, 999n)).toBe("ACTIVE");
        expect(statusAfterPayments("ACTIVE", 1000n, 1000n)).toBe("PAID");
        expect(statusAfterPayments("PAID", 1000n, 400n)).toBe("ACTIVE");
    });

    it("never leaves CANCELLED (only the user sets it)", () => {
        expect(statusAfterPayments("CANCELLED", 1000n, 1000n)).toBe("CANCELLED");
        expect(statusAfterPayments("CANCELLED", 1000n, 0n)).toBe("CANCELLED");
    });
});
