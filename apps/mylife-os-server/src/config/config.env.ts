import * as dotenv from "dotenv";
import { SecureEnv } from "./config.secureEnv";
import { SecurityHeaders } from "./config.secureHeader";

dotenv.config();

export const env = SecureEnv.get;
export const isProd = SecureEnv.isProduction();
export const isDev = SecureEnv.isDevelopment();
export const corsOrigins = SecureEnv.getCorsOrigins;
export const fileConfig = SecureEnv.getFileConfig();
export const list = SecureEnv.getList;
export const header = SecurityHeaders;
