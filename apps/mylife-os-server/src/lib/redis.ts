import { Redis } from "@upstash/redis";
import { env } from "../config/config.env";

// Using environment variables for security
const redisUrl = env("UPSTASH_REDIS_REST_URL");
const redisToken = env("UPSTASH_REDIS_REST_TOKEN");

if (!redisUrl || !redisToken) {
  throw new Error("Redis credentials are missing in .env file");
}

/** Longest one Redis request may take, retries included. */
export const REDIS_REQUEST_TIMEOUT_MS = 3_000;

/**
 * The Upstash client has no timeout of its own, so a stalled connection would hang the
 * request that waits for it. `signal` must be a function: it is called once per request
 * (a fresh limit each time), and the client then throws when the limit is reached. With a
 * plain AbortSignal the client would return a fake result instead of an error.
 */
export const createRedisClient = (
  config: { url: string; token: string },
  timeoutMs: number = REDIS_REQUEST_TIMEOUT_MS
): Redis => new Redis({ ...config, signal: () => AbortSignal.timeout(timeoutMs) });

export const redis = createRedisClient({ url: redisUrl, token: redisToken });
