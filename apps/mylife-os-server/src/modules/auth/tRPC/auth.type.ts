import { UserRoleDto } from "@/server/interfaces/interface.constants";

export interface DeviceContextInput {
    userAgent: string | null;
    deviceFingerprint: string | null;
}

export interface LoginOtpSessionData {
    userId: string;
    email: string;
    deviceFingerprint: string;
    userAgent: string | null;
}

export interface LoginOtpRedisRecord {
    otpHash: string;
    attempts: number;
    lastSentAt: number;
}

export interface OtpChallengeResponseData {
    requiresOtp: true;
    expiresIn: number;
    cooldownSeconds: number;
}

export interface ResendOtpResponseData {
    expiresIn: number;
    cooldownSeconds: number;
}

export interface SignInSuccessData {
    deviceId: string;
}

export interface SignInResponseDto {
    success: boolean;
    message: string;
    data: SignInSuccessData | OtpChallengeResponseData | Record<string, never>;
}

export interface AuthTokenClaims {
    userId: string;
    role: UserRoleDto;
    deviceFingerprint: string;
}