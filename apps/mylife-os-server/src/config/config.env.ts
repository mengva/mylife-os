import * as dotenv from "dotenv";
import { SecureEnv } from "./config.secureEnv";
import { SecurityHeaders } from "./config.secureHeader";

dotenv.config();

export const env = SecureEnv.get;
export const header = SecurityHeaders;