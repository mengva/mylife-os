export type SignDto = "HS256" | "HS384" | "HS512" | "RS256" | "RS384" | "RS512" | "ES256" | "ES384" | "ES512" | "PS256" | "PS384" | "PS512";

export class Helper {

    public static codeExpiredIn(second: number) {
        // Set the OTP code to expire in m minutes
        return new Date(Date.now() + second * 1000) as Date;
    }

    public static currentDate() {
        // Get the current date and time
        return new Date(Date.now()) as Date;
    }

    public static setCurrentDate(day: number) {
        return new Date(Date.now() + day);
    }

}