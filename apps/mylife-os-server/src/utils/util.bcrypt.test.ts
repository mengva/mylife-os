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
