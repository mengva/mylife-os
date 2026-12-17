import { isProd } from "../config/config.env";

export interface CookieOptionDto {
    sameSite: 'strict' | 'lax' | 'none';
    secure: boolean;
    httpOnly: boolean;
    domain?: string;
    maxAge: number;
    path: string;
}

export class CookieHelper {
    private static tokenExpriresIn = 60 * 60 * 24 * 30; // 30 days in seconds

    public static option: CookieOptionDto = {
        sameSite: isProd ? 'strict' : 'lax',
        secure: isProd,
        httpOnly: true,
        domain: undefined,
        maxAge: this.tokenExpriresIn, // 30d 
        path: '/',
    }
}