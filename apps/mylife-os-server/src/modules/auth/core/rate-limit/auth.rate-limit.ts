import { redis } from "@/server/lib/redis";

/**
 * Shared rate limit management.
 * 
 * Uses Redis INCR + EXPIRE NX pipeline for atomic counter with TTL.
 * Same logic as the original tRPCAuthRepository.incrementWithTtl().
 * 
 * No separate Redis clients are instantiated for REST and tRPC.
 * Both transports share the same Redis instance.
 */

/**
 * Atomic counter with TTL.
 * 
 * INCR and EXPIRE NX run in one pipeline, so a crash cannot leave a key
 * without a TTL.
 * 
 * @param key - Rate limit key (should be namespaced, e.g. "rl:auth:ip:127.0.0.1")
 * @param ttlSeconds - Time-to-live in seconds (default: 900 = 15 minutes)
 * @returns The current count after increment. Returns 1 if the key was just created.
 * 
 * @throws {AuthError} If Redis operation fails
 */
export async function incrementWithTtl(
    key: string,
    ttlSeconds: number = 900
): Promise<number> {
    const [count] = await redis
        .pipeline()
        .incr(key)
        .expire(key, ttlSeconds, "NX")
        .exec<[number, number]>();

    return count;
}

/**
 * Delete a Redis key.
 * 
 * Same logic as the original tRPCAuthRepository.deleteKey().
 * 
 * @param key - Redis key to delete
 * @returns Promise resolving when key is deleted
 * 
 * @throws {AuthError} If Redis operation fails
 */
export async function deleteKey(key: string): Promise<void> {
    await redis.del(key);
}

/**
 * Rate limit key prefixes for authentication.
 * 
 * These prefixes should be used consistently between REST and tRPC adapters
 * to ensure cross-transport rate limiting compatibility.
 */
export const RateLimitKeys = {
    /** Rate limit by IP address */
    BY_IP: (ip: string) => `rl:auth:ip:${ip}`,

    /** Rate limit by user ID */
    BY_USER: (userId: string) => `rl:auth:user:${userId}`,

    /** Rate limit by email (for sign-in attempts) */
    BY_EMAIL: (email: string) => `rl:auth:email:${email}`,

    /** Rate limit for OTP send attempts */
    OTP_SEND: (identifier: string) => `rl:auth:otp:${identifier}`,

    /** Rate limit for OTP verify attempts */
    OTP_VERIFY: (challengeId: string) => `rl:auth:otp:verify:${challengeId}`,

    /** Rate limit for code sign-in resend */
    SIGNIN_OTP_RESEND: (userId: string) => `rl:auth:signin_otp:${userId}`,

    /** General auth rate limit */
    AUTH_GENERAL: 'rl:auth:general',
};

/**
 * Default rate limit configurations.
 * 
 * These values should match the existing constants in auth.type.ts
 * and auth.services.ts to ensure behavioral consistency.
 */
export const RateLimitConfig = {
    /** Default window in seconds (15 minutes) */
    WINDOW_SECONDS: 900,

    /** Default max requests per window */
    MAX_REQUESTS: 10,

    /** OTP send max attempts per 6 seconds */
    OTP_SEND_MAX: 6,

    /** OTP verify max attempts */
    OTP_VERIFY_MAX: 10,

    /** Code sign-in resend max attempts */
    SIGNIN_OTP_RESEND_MAX: 6,

    /** Minimum response time padding in ms */
    MIN_RESPONSE_MS: 1200,
};