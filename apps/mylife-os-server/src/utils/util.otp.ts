import crypto from "crypto";

export class OtpHelper {
    public static generateOTP() {
        // Generate a random 6 digit OTP
        return (Math.floor(100000 + Math.random() * 900000)).toString() as string;
    }

    public static generateOTPSignIn() {
        // Generate a random 8 digit OTP for sign in
        return (Math.floor(10000000 + Math.random() * 90000000)).toString() as string;
    }

    public static generateSecureOtp(): string {
        return crypto.randomInt(100000, 1000000).toString();
    }
}