import { describe, expect, it } from "bun:test";
import { BCRYPT_COST, BcryptHelper } from "./util.bcrypt";

describe("password hashing", () => {
    it("creates bcrypt hashes at the configured cost", async () => {
        const hash = await BcryptHelper.bcryptHash("a password used only by this test");

        expect(BCRYPT_COST).toBe(12);
        expect(hash).toMatch(/^\$2[aby]\$12\$/);
        expect(await BcryptHelper.bcryptCompare("a password used only by this test", hash)).toBe(true);
    });
});

describe("older, cheaper hashes", () => {
    const hashAt = (cost: number) => `$2b$${String(cost).padStart(2, "0")}$${"a".repeat(53)}`;

    it("asks for a new hash only when the cost is below the configured one", () => {
        expect(BcryptHelper.needsRehash(hashAt(10))).toBe(true);
        expect(BcryptHelper.needsRehash(hashAt(12))).toBe(false);
        expect(BcryptHelper.needsRehash(hashAt(13))).toBe(false);
        expect(BcryptHelper.needsRehash("not-a-bcrypt-hash")).toBe(false);
    });

    it("adds exactly the work a cheaper hash saved, so a failed check always costs the same", () => {
        // Cost n means 2^n rounds: the check itself plus the added rounds must equal 2^12.
        for (const cost of [4, 8, 10, 11, 12]) {
            const added = BcryptHelper.missingCosts(hashAt(cost)).reduce((sum, c) => sum + 2 ** c, 0);
            expect(2 ** cost + added).toBe(2 ** BCRYPT_COST);
        }
        expect(BcryptHelper.missingCosts("not-a-bcrypt-hash")).toEqual([]);
    });
});
