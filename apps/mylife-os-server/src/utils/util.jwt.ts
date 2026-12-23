import { env } from "../config/config.env";
import * as jwt from "jsonwebtoken";
import { UserRoleDto } from "../interfaces/interface.constants";

export interface GeneratePayloadDto {
    userId: string;
    role: UserRoleDto;
    // userAgent: string;
    deviceFingerprint: string;
}

export interface VerifyTokenPayloadDto {
    userId: string;
    role: UserRoleDto;
    // userAgent: string;
    deviceFingerprint: string;
    exp: number; // Expiration time in seconds since the epoch
    iat: number;
}

export class JwtHelper {
    public static async generateToken(payload: GeneratePayloadDto): Promise<string> {
        const secret = env("USER_SECRET");
        const expiresIn = env("ACCESS_TOKEN_EXPIRES_IN"); // Example: "1d" or "24h"

        if (!secret || !expiresIn) {
            throw new Error("Secret key or expiration time is not defined in environment variables");
        }

        const signOptions: jwt.SignOptions = {
            algorithm: env("ALGORITHM") as jwt.Algorithm,
            // If your env is a string like "1d", remove parseInt. 
            // If it's a number of seconds, keep parseInt.
            expiresIn: expiresIn as any, // jwt library can handle string formats like "1d", "24h" directly
        };

        return jwt.sign(payload, secret, signOptions);
    }

    public static async verifyTokenSecret(token: string): Promise<VerifyTokenPayloadDto> {
        if (!token) {
            throw new Error("Token is not provided");
        }

        const secret = env("USER_SECRET");
        if (!secret) {
            throw new Error("Secret key is not defined");
        }

        try {
            // We use a manual Promise to handle potential errors cleanly
            const decoded = jwt.verify(token, secret) as VerifyTokenPayloadDto;
            return decoded;
        } catch (error) {
            // Handle expired or malformed token (the jwt error stays available as `cause`)
            throw new Error("Invalid or expired token", { cause: error });
        }
    }
}