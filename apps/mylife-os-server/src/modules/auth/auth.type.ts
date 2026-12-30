import type { ServerResponseDto } from "@/server/interfaces/interface.constants";
import { SIGNIN_OTP_TOKEN_NAME, SIGNIN_RESET_TOKEN_NAME } from "@/server/utils/util.variable";

// ---------------------------------------------------------------------------
// Response types
// ---------------------------------------------------------------------------

// If your old auth.type.ts already had a more exact SignInResponseDto, keep that one.
export type SignInResponseDto = ServerResponseDto;

// ---------------------------------------------------------------------------
// Redis payloads
// ---------------------------------------------------------------------------

export type SignInOtpSession = {
    userId: string;
    email: string;
    deviceFingerprint: string;
    userAgent?: string;
    /** true when the email is not a real account. Looks identical to a real session from outside. */
    isDecoy?: boolean;
};

export type SignInOtpRecord = {
    otpHash: string;
    lastSentAt: number;
};

/** Reset-password flow. Same shape as the sign-in session; kept as its own type on purpose. */
export type PasswordResetSession = {
    userId: string;
    email: string;
    deviceFingerprint: string;
    /** true when the email is not a real account. Looks identical to a real session from outside. */
    isDecoy?: boolean;
};

export type PasswordResetOtpRecord = {
    otpHash: string;
    lastSentAt: number;
};

/**
 * Self-registration waiting for its email code. No account exists yet.
 * isDecoy: the email already has an account; no account is created. New registrations are refused
 * before a code is sent, so this is only true for sessions created before that check existed.
 */
export type RegisterSession = {
    /** Hash of the normalized email: the key of the code (one code per email). */
    emailHash: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    /** bcrypt hash of the chosen password ("" for a decoy). Never the plain password. */
    passwordHash: string;
    deviceFingerprint: string;
    isDecoy?: boolean;
};

export type RegisterOtpRecord = {
    otpHash: string;
    lastSentAt: number;
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const AUTH_CONSTANTS = {
    // Device-verification OTP (password flow)
    OTP_TTL_SECONDS: 300, // 5 minutes
    OTP_MAX_ATTEMPTS: 5,
    OTP_RESEND_COOLDOWN_SECONDS: 60,
    OTP_CHALLENGE_COOKIE: "otp_challenge",
    OTP_CHALLENGE_REDIS_PREFIX: "auth:otp_challenge:",

    // Rate limit
    RATE_LIMIT_WINDOW_SECONDS: 900, // 15 minutes
    CHANGE_PASSWORD_MAX_ATTEMPTS: 5,
    RATE_LIMIT_MAX_REQUESTS: 10,
    SIGN_IN_MAX_PER_EMAIL: 30, // password sign-ins for one account, from all addresses together

    // Email-code sign-in flow (no password)
    SIGN_IN_OTP_COOKIE: SIGNIN_OTP_TOKEN_NAME,
    SIGN_IN_OTP_SESSION_PREFIX: SIGNIN_RESET_TOKEN_NAME.trim() + ":",
    SIGN_IN_OTP_TTL_SECONDS: 300, // 5 minutes
    SIGN_IN_OTP_RESEND_COOLDOWN_SECONDS: 60, // 1 minute
    SIGN_IN_OTP_MAX_ATTEMPTS: 5,
    /** Minimum response time for send/resend code, so real and unknown emails take the same time. */
    SIGN_IN_OTP_MIN_RESPONSE_MS: 1200,

    // Reset-password flow (email code)
    PASSWORD_RESET_SESSION_PREFIX: "auth:pwd_reset:session:",
    PASSWORD_RESET_OTP_PREFIX: "auth:pwd_reset:otp:",
    PASSWORD_RESET_TTL_SECONDS: 600, // 10 minutes
    PASSWORD_RESET_RESEND_COOLDOWN_SECONDS: 60, // 1 minute
    PASSWORD_RESET_MAX_ATTEMPTS: 5,

    // Self-registration flow (email code)
    REGISTER_SESSION_PREFIX: "auth:register:session:",
    REGISTER_OTP_PREFIX: "auth:register:otp:",
    REGISTER_TTL_SECONDS: 600, // 10 minutes
    REGISTER_RESEND_COOLDOWN_SECONDS: 60, // 1 minute
    REGISTER_MAX_ATTEMPTS: 5,
    /** Register requests per IP per rate-limit window. */
    REGISTER_MAX_PER_IP: 10,
    /** Register requests per phone number per rate-limit window (limits probing which numbers are used). */
    REGISTER_MAX_PER_PHONE: 5,
} as const;