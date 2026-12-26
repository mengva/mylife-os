import * as dotenv from "dotenv";
import { SecureEnv } from "./config.secureEnv";
// Keep this file a leaf: config.secureHeader, trpc.context, redis and the cookie helpers all
// depend on it, so loading any of them here creates an import cycle at startup.
// Code that needs SecurityHeaders uses the config.secureHeader module directly.

dotenv.config();

export const env = SecureEnv.get;
export const isProd = SecureEnv.isProduction();
export const isDev = SecureEnv.isDevelopment();
export const corsOrigins = SecureEnv.getCorsOrigins;
export const fileConfig = SecureEnv.getFileConfig();
export const list = SecureEnv.getList;
/**
 * Self-registration on /register. PUBLIC_REGISTRATION decides when it is set. Unset, it is open
 * in development only, so a deployment stays closed until it explicitly opts in.
 */
export const isPublicRegistrationOpen = (): boolean =>
    SecureEnv.getBoolean("PUBLIC_REGISTRATION", SecureEnv.isDevelopment());
