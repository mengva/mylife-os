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

/** How long to wait for an answer before the same request is sent once more. */
export const REDIS_ASK_AGAIN_MS = 1_000;

/**
 * Sends a request again when no answer comes, and takes the first answer. A stalled connection
 * then costs a second instead of the whole request. The earlier ones stay open, so a connection
 * that is only slow still answers. It ends with the first request: at its time limit.
 *
 * Only for requests that may arrive more than once.
 */
export const askAgainWhenSlow = <T>(
  ask: () => Promise<T>,
  askAgainMs: number = REDIS_ASK_AGAIN_MS,
  limitMs: number = REDIS_REQUEST_TIMEOUT_MS
): Promise<T> => {
  const timers: Array<ReturnType<typeof setTimeout>> = [];
  return new Promise<T>((resolve, reject) => {
    const send = () => void ask().then(resolve, reject);
    send();
    for (let at = askAgainMs; at < limitMs; at += askAgainMs) timers.push(setTimeout(send, at));
  }).finally(() => timers.forEach(clearTimeout));
};
