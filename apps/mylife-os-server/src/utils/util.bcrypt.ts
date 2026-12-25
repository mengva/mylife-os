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
}
