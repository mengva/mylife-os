import * as bcrypt from "bcryptjs"

/** Calibrated for production authentication; benchmark before increasing again. */
export const BCRYPT_COST = 12;

export class BcryptHelper {
    public static async bcryptHash(code: string): Promise<string> {
        const salt = await bcrypt.genSalt(BCRYPT_COST);
        const hashed = await bcrypt.hash(code, salt);
        return hashed;
    }

    public static async bcryptCompare(code: string, hashedCode: string) {
        return await bcrypt.compare(code, hashedCode);
    }

    /** True for a hash made before the cost was raised to BCRYPT_COST. */
    public static needsRehash(hashedCode: string): boolean {
        return bcrypt.getRounds(hashedCode) < BCRYPT_COST;
    }

    /**
     * The costs whose work, added to one check of `hashedCode`, equals one check at BCRYPT_COST.
     * Cost n is 2^n rounds, so 2^10 + (2^10 + 2^11) = 2^12.
     */
    public static missingCosts(hashedCode: string): number[] {
        const costs: number[] = [];
        for (let cost = bcrypt.getRounds(hashedCode); cost < BCRYPT_COST; cost++) costs.push(cost);
        return costs;
    }

    /**
     * Call after a failed check. An old, cheaper hash answers faster than the dummy hash used for
     * an unknown email, which would show that the account exists. This does the missing work.
     */
    public static async padFailedCompare(code: string, hashedCode: string): Promise<void> {
        for (const cost of BcryptHelper.missingCosts(hashedCode)) await bcrypt.hash(code, cost);
    }
}
