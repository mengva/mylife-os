import crypto from "crypto";

export class OtpHelper {
    public static generateSecureOtp(): string {
        return crypto.randomInt(100000, 1000000).toString();
    }
}