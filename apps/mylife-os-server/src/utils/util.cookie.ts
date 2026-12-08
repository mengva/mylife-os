import { env } from "../config/config.env";

export interface CookieOptionDto {
    sameSite: 'strict' | 'lax' | 'none';
    secure: boolean;
    httpOnly: boolean;
    domain?: string;
    maxAge: number;
    path: string;
}

export class CookieHelper {
    private static isProduction = env("NODE_ENV") === 'production'

    private static tokenExpriresIn = Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 30); // 30 days in seconds

    public static option: CookieOptionDto = {
        sameSite: this.isProduction ? 'lax' : 'lax',
        secure: this.isProduction,
        httpOnly: true,
        domain: undefined,
        maxAge: 60 * 60 * 24 * 30, // 30d 
        path: '/',
    }
}